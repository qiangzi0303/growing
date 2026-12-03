package com.qiangzi0303.growing;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.HashMap;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Validated immutable resource inventory. Signatures cover original UTF-8 bytes. */
final class ResourceManifest {
    static final int MAX_MANIFEST_BYTES=4*1024*1024, MAX_SIGNATURE_BYTES=1024, MAX_FILES=10000;
    static final long MAX_FILE_BYTES=25L*1024*1024, MAX_TOTAL_BYTES=512L*1024*1024, MAX_SAFE_INTEGER=9007199254740991L;
    static final class Entry {
        final String path, sha256;
        final long sizeBytes;
        Entry(String path,String sha256,long sizeBytes){this.path=path;this.sha256=sha256;this.sizeBytes=sizeBytes;}
    }
    final long version;
    final int contract;
    final String keyId, notes;
    final Map<String,Entry> files;
    private final byte[] raw;
    private ResourceManifest(byte[] raw,long version,int contract,String keyId,String notes,Map<String,Entry> files){
        this.raw=raw.clone();this.version=version;this.contract=contract;this.keyId=keyId;this.notes=notes;
        this.files=Collections.unmodifiableMap(files);
    }
    byte[] bytes(){return raw.clone();}

    static ResourceManifest baseline(byte[] raw)throws IOException{return parse(raw,true,0,0);}

    static ResourceManifest verify(byte[] raw,byte[] signature,Map<String,String> keys,int contract,int apk)throws IOException{
        if(signature==null||signature.length<256||signature.length>MAX_SIGNATURE_BYTES)throw new IOException("Invalid resource signature size");
        ResourceManifest manifest=parse(raw,false,contract,apk);
        String encoded=keys.get(manifest.keyId);
        if(encoded==null||encoded.length()>2048)throw new IOException("Unknown resource signing key");
        try{
            RSAPublicKey key=(RSAPublicKey)KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.getDecoder().decode(encoded)));
            if(key.getModulus().bitLength()<2048||key.getModulus().bitLength()>8192)throw new IOException("Unsupported resource signing key size");
            Signature verifier=Signature.getInstance("SHA256withRSA");verifier.initVerify(key);verifier.update(raw);
            if(!verifier.verify(signature))throw new IOException("Resource signature mismatch");
            return manifest;
        }catch(IOException e){throw e;}catch(Exception e){throw new IOException("Invalid resource signature",e);}
    }

    static JSONObject json(byte[] raw,int limit)throws IOException{
        if(raw==null||raw.length==0||raw.length>limit)throw new IOException("Invalid JSON size");
        try{
            String value=StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(raw)).toString();
            return new JSONObject(value);
        }catch(Exception e){throw new IOException("Invalid UTF-8 JSON",e);}
    }
    static long number(JSONObject object,String key,long min,long max)throws IOException{
        Object value=object.opt(key);
        if(!(value instanceof Number))throw new IOException("Invalid numeric field: "+key);
        double number=((Number)value).doubleValue();long integer=((Number)value).longValue();
        if(!Double.isFinite(number)||number!=integer||integer<min||integer>max)throw new IOException("Invalid numeric field: "+key);
        return integer;
    }
    private static String string(JSONObject object,String key,int max)throws IOException{
        Object value=object.opt(key);
        if(!(value instanceof String)||((String)value).length()>max)throw new IOException("Invalid text field: "+key);
        return (String)value;
    }
    private static ResourceManifest parse(byte[] raw,boolean baseline,int contract,int apk)throws IOException{
        try{
            JSONObject value=json(raw,MAX_MANIFEST_BYTES);
            if(number(value,"schemaVersion",1,1)!=1)throw new IOException("Unsupported manifest");
            long version=0;String key="",notes="";
            if(!baseline){
                version=number(value,"resourceVersion",1,MAX_SAFE_INTEGER);
                if(number(value,"shellContract",1,Integer.MAX_VALUE)!=contract)throw new IOException("Incompatible resource shell");
                long minimum=number(value,"minApkVersionCode",1,Integer.MAX_VALUE);
                long maximum=value.has("maxApkVersionCode")?number(value,"maxApkVersionCode",minimum,Integer.MAX_VALUE):Integer.MAX_VALUE;
                if(apk<minimum||apk>maximum)throw new IOException("Incompatible APK version");
                key=string(value,"keyId",80);if(!key.matches("[A-Za-z0-9._-]{1,80}"))throw new IOException("Invalid key id");
                if(!string(value,"commit",64).matches("[a-f0-9]{40,64}"))throw new IOException("Invalid resource commit");
                String createdAt=string(value,"createdAt",40);
                if(!createdAt.matches("(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\\.[0-9]{1,9})?(?:Z|[+-][0-9]{2}:[0-9]{2})"))
                    throw new IOException("Invalid creation time");
                java.time.OffsetDateTime.parse(createdAt);notes=string(value,"notes",4000);
            }
            JSONArray list=value.getJSONArray("files");
            if(list.length()<2||list.length()>MAX_FILES)throw new IOException("Invalid resource file count");
            Map<String,Entry> files=new LinkedHashMap<>();Map<String,Long> hashes=new HashMap<>();long total=0;
            for(int i=0;i<list.length();i++){
                JSONObject entry=list.getJSONObject(i);String path=string(entry,"path",1024),sha=string(entry,"sha256",64);
                if(!isResourcePath(path)||!sha.matches("[a-f0-9]{64}")||files.containsKey(path))throw new IOException("Invalid resource path or hash");
                long size=number(entry,"sizeBytes",0,MAX_FILE_BYTES);total+=size;
                if(hashes.containsKey(sha)&&hashes.get(sha)!=size)throw new IOException("Conflicting resource hash sizes");
                hashes.put(sha,size);
                if(total>MAX_TOTAL_BYTES)throw new IOException("Resource set too large");
                files.put(path,new Entry(path,sha,size));
            }
            for(String entry:new String[]{"web/app-design/index.html","web/cloud/index.html"})
                if(!files.containsKey(entry)||files.get(entry).sizeBytes==0)throw new IOException("Missing resource entry page");
            return new ResourceManifest(raw,version,contract,key,notes,files);
        }catch(IOException e){throw e;}catch(Exception e){throw new IOException("Invalid resource manifest",e);}
    }
    static boolean isFrozenPath(String path){
        for(String name:new String[]{"sync-core.js","pomodoro-sync.js","trial-question-manifest.js","trial-question-reset.js","trial-question-client.js","cloud-agent.js"})
            if(("web/cloud/"+name).equals(path))return true;
        return false;
    }
    static boolean isResourcePath(String path){
        if(path==null||!path.startsWith("web/")||path.length()>1024||isFrozenPath(path))return false;
        if(path.indexOf('\\')>=0||path.indexOf('%')>=0||path.indexOf('?')>=0||path.indexOf('#')>=0||path.indexOf(':')>=0)return false;
        if(path.toLowerCase(Locale.ROOT).matches(".*\\.(dex|so|class|jar|apk|exe|dll)$"))return false;
        for(int i=0;i<path.length();i++){
            char c=path.charAt(i);
            if(c<32||(c>=127&&c<=159)||Character.isSurrogate(c))return false;
        }
        for(String part:path.split("/",-1))if(part.isEmpty()||part.startsWith("."))return false;
        return true;
    }
}
