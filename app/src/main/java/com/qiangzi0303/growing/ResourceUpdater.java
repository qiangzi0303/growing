package com.qiangzi0303.growing;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.util.Collections;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import java.util.function.BooleanSupplier;
import java.util.zip.GZIPInputStream;
import org.json.JSONObject;

/** Synchronous public-resource transport; caller owns background executor and Wi-Fi/UI policy. */
final class ResourceUpdater {
    static final class Config {
        final boolean enabled;
        final String origin,channel;
        final int shellContract;
        final Map<String,String> publicKeys;
        private Config(boolean enabled,String origin,String channel,int contract,Map<String,String> keys){
            this.enabled=enabled;this.origin=origin;this.channel=channel;this.shellContract=contract;
            this.publicKeys=Collections.unmodifiableMap(keys);
        }
        static Config parse(byte[] bytes)throws IOException{
            try{
                JSONObject json=ResourceManifest.json(bytes,32768);
                Object enabled=json.opt("enabled");if(!(enabled instanceof Boolean))throw new IOException("Missing resource update switch");
                String origin=json.getString("origin");URI uri=new URI(origin);
                if(!"https".equals(uri.getScheme())||uri.getHost()==null||uri.getRawUserInfo()!=null||uri.getRawQuery()!=null||uri.getRawFragment()!=null
                    ||!(uri.getRawPath()==null||uri.getRawPath().isEmpty())||uri.getPort()>65535||uri.getPort()==0)
                    throw new IOException("Invalid resource update origin");
                String channel=json.getString("channel");if(!channel.equals("stable")&&!channel.equals("preview"))throw new IOException("Invalid resource update channel");
                int contract=(int)ResourceManifest.number(json,"shellContract",1,Integer.MAX_VALUE);
                JSONObject values=json.getJSONObject("publicKeys");Map<String,String> keys=new HashMap<>();
                if(values.length()>8)throw new IOException("Too many resource signing keys");
                for(Iterator<String> iterator=values.keys();iterator.hasNext();){
                    String key=iterator.next();Object value=values.get(key);
                    if(!key.matches("[A-Za-z0-9._-]{1,80}")||!(value instanceof String)||((String)value).length()>2048)throw new IOException("Invalid resource public key");
                    keys.put(key,(String)value);
                }
                if((Boolean)enabled&&keys.isEmpty())throw new IOException("Resource signing key is not configured");
                return new Config((Boolean)enabled,origin,channel,contract,keys);
            }catch(IOException e){throw e;}catch(Exception e){throw new IOException("Invalid resource update configuration",e);}
        }
    }
    static final class Update {
        final ResourceManifest manifest;
        final byte[] signature;
        final long version,downloadBytes;
        final String notes;
        private Update(ResourceManifest manifest,byte[] signature,long missing){
            this.manifest=manifest;this.signature=signature.clone();version=manifest.version;downloadBytes=missing;notes=manifest.notes;
        }
    }
    interface Connections { HttpURLConnection open(URL url)throws IOException; }
    private final ResourceStore store;
    private final Config config;
    private final int apk;
    private final Connections connections;
    ResourceUpdater(ResourceStore store,Config config,int apk){this(store,config,apk,url->(HttpURLConnection)url.openConnection());}
    ResourceUpdater(ResourceStore store,Config config,int apk,Connections connections){this.store=store;this.config=config;this.apk=apk;this.connections=connections;}

    Update check()throws IOException{
        if(!config.enabled)return null;
        byte[] raw=fetch("/updates/resources/latest?shellContract="+config.shellContract+"&apkVersionCode="+apk+"&channel="+config.channel,32768,true);
        if(raw==null)return null;
        try{
            JSONObject latest=ResourceManifest.json(raw,32768);
            long version=ResourceManifest.number(latest,"resourceVersion",1,ResourceManifest.MAX_SAFE_INTEGER);
            if(version<=store.highestVersion()||store.isQuarantined(version))return null;
            String base="/updates/resources/manifests/"+version;
            if(!latest.getString("manifestUrl").equals(base+".json")||!latest.getString("signatureUrl").equals(base+".sig"))throw new IOException("Invalid resource manifest location");
            byte[] body=fetch(base+".json",ResourceManifest.MAX_MANIFEST_BYTES,false);
            byte[] signature=fetch(base+".sig",ResourceManifest.MAX_SIGNATURE_BYTES,false);
            ResourceManifest manifest=ResourceManifest.verify(body,signature,config.publicKeys,config.shellContract,apk);
            if(manifest.version!=version)throw new IOException("Resource pointer and manifest disagree");
            return new Update(manifest,signature,store.missingBytes(manifest));
        }catch(IOException e){throw e;}catch(Exception e){throw new IOException("Invalid resource update response",e);}
    }
    void download(Update update)throws IOException{
        download(update,()->true);
    }
    void download(Update update,BooleanSupplier allowed)throws IOException{
        if(!config.enabled)throw new IOException("Resource updates are disabled");
        requireAllowed(allowed);
        store.stage(update.manifest,update.signature,hash->{
            requireAllowed(allowed);
            return new FilterInputStream(open("/updates/resources/files/"+hash,false)){
                @Override public int read()throws IOException{requireAllowed(allowed);return in.read();}
                @Override public int read(byte[] bytes,int offset,int length)throws IOException{requireAllowed(allowed);return in.read(bytes,offset,length);}
            };
        });
    }
    private static void requireAllowed(BooleanSupplier allowed)throws IOException{
        if(!allowed.getAsBoolean())throw new IOException("Resource download paused because the network policy changed");
    }
    private byte[] fetch(String path,int maximum,boolean allowNoContent)throws IOException{
        try(InputStream input=open(path,allowNoContent)){return input==null?null:ResourceStore.read(input,maximum);}
    }
    private InputStream open(String path,boolean allowNoContent)throws IOException{
        if(!path.startsWith("/updates/resources/")||path.startsWith("//")||path.indexOf('\\')>=0||path.indexOf('#')>=0)throw new IOException("Invalid resource path");
        HttpURLConnection connection=connections.open(new URL(config.origin+path));
        try{
            connection.setConnectTimeout(10000);connection.setReadTimeout(20000);
            connection.setInstanceFollowRedirects(false);connection.setUseCaches(false);
            connection.setRequestProperty("User-Agent","Growing-Android-Resources/1");
            connection.setRequestProperty("Cache-Control","no-cache");connection.setRequestProperty("Accept-Encoding","gzip");
            int status=connection.getResponseCode();
            if(allowNoContent&&status==204){connection.disconnect();return null;}
            if(status!=200)throw new IOException("Resource server returned HTTP "+status);
            InputStream content=connection.getInputStream();String encoding=connection.getHeaderField("Content-Encoding");
            if("gzip".equalsIgnoreCase(encoding))content=new GZIPInputStream(content);
            else if(encoding!=null&&!encoding.isEmpty()&&!encoding.equalsIgnoreCase("identity"))throw new IOException("Unsupported resource encoding");
            final long deadline=System.nanoTime()+120_000_000_000L;
            return new FilterInputStream(content){
                private void check()throws IOException{if(Thread.currentThread().isInterrupted()||System.nanoTime()>deadline)throw new IOException("Resource download interrupted or timed out");}
                @Override public int read()throws IOException{check();return super.read();}
                @Override public int read(byte[] data,int offset,int length)throws IOException{check();return in.read(data,offset,length);}
                @Override public void close()throws IOException{try{super.close();}finally{connection.disconnect();}}
            };
        }catch(IOException|RuntimeException error){connection.disconnect();throw error;}
    }
}
