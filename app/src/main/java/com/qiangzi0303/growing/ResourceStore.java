package com.qiangzi0303.growing;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.*;
import org.json.JSONArray;
import org.json.JSONObject;

/** App-private content store. It never reads or removes account/WebView storage. */
final class ResourceStore {
    interface Assets { InputStream open(String path)throws IOException; }
    interface Downloader { InputStream open(String sha256)throws IOException; }
    static final class Snapshot {
        private final ResourceStore owner;
        final ResourceManifest manifest;
        Snapshot(ResourceStore owner,ResourceManifest manifest){this.owner=owner;this.manifest=manifest;}
        long version(){return manifest.version;}
        InputStream open(String path)throws IOException{
            ResourceManifest.Entry entry=manifest.files.get(path);
            return entry==null?null:owner.openEntry(entry);
        }
    }
    private final File root,objects,releases,staging,stateFile,backupFile;
    private final ResourceManifest baseline;
    private final Assets assets;
    private final Map<String,String> keys;
    private final Map<String,ResourceManifest.Entry> baseByHash=new HashMap<>();
    private final int contract,apk;
    private JSONObject state;
    private volatile Snapshot snapshot;
    private boolean bootStarted;
    private final Object downloadLock=new Object();

    ResourceStore(File directory,ResourceManifest baseline,Assets assets,Map<String,String> keys,int contract,int apk)throws IOException{
        this.root=directory.getCanonicalFile();this.baseline=baseline;this.assets=assets;
        this.keys=Collections.unmodifiableMap(new HashMap<>(keys));this.contract=contract;this.apk=apk;
        objects=new File(root,"objects");releases=new File(root,"releases");staging=new File(root,"staging");
        stateFile=new File(root,"state.json");backupFile=new File(root,"state.bak");
        for(File dir:new File[]{root,objects,releases,staging}){
            if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("Cannot create resource update directory");
            if(!dir.getCanonicalPath().equals(dir.getAbsolutePath()))throw new IOException("Resource directory may not be a symbolic link");
        }
        for(ResourceManifest.Entry entry:baseline.files.values())baseByHash.put(entry.sha256,entry);
        state=loadState();
    }
    private JSONObject loadState()throws IOException{
        if(!stateFile.exists()&&!backupFile.exists())return new JSONObject();
        for(File candidate:new File[]{stateFile,backupFile}){
            if(!candidate.isFile())continue;
            try{
                JSONObject value=ResourceManifest.json(read(candidate,128*1024),128*1024);
                for(String key:new String[]{"current","previous","pending","attempts","restore","downloading","apkVersionCode"})
                    if(value.has(key))ResourceManifest.number(value,key,0,ResourceManifest.MAX_SAFE_INTEGER);
                JSONObject highest=value.optJSONObject("highest");
                if(value.has("highest")&&highest==null)throw new IOException("Invalid resource state");
                if(highest!=null)for(Iterator<String> i=highest.keys();i.hasNext();)ResourceManifest.number(highest,i.next(),0,ResourceManifest.MAX_SAFE_INTEGER);
                JSONArray blocked=value.optJSONArray("quarantine");
                if(value.has("quarantine")&&blocked==null)throw new IOException("Invalid resource quarantine");
                if(blocked!=null)for(int i=0;i<blocked.length();i++){
                    Object item=blocked.get(i);if(!(item instanceof Number)||((Number)item).doubleValue()!=((Number)item).longValue()||((Number)item).longValue()<1)throw new IOException("Invalid resource quarantine");
                }
                return value;
            }catch(Exception ignored){/* A durable backup survives interruption of state replacement. */}
        }
        throw new IOException("Resource state is damaged; use the bundled classroom");
    }
    private synchronized void save()throws IOException{
        try{
            byte[] content=state.toString().getBytes(StandardCharsets.UTF_8);
            if(stateFile.isFile()){
                byte[] old=read(stateFile,128*1024);
                try{ResourceManifest.json(old,128*1024);atomicWrite(backupFile,old);}catch(IOException ignored){/* Keep the valid backup. */}
            }
            atomicWrite(stateFile,content);
            if(!backupFile.exists())atomicWrite(backupFile,content);
        }catch(RuntimeException e){throw new IOException("Cannot save resource state",e);}
    }
    synchronized Snapshot beginSession()throws IOException{
        if(snapshot!=null)return snapshot;
        if(state.has("apkVersionCode")&&state.optLong("apkVersionCode",0)!=apk){
            // A newly installed APK contains its own tested baseline. Do not let a
            // previously downloaded classroom hide fixes included in that APK.
            for(String field:new String[]{"current","previous","pending","attempts","restore","downloading"})state.remove(field);
        }
        put(state,"apkVersionCode",apk);
        long current=state.optLong("current",0),previous=state.optLong("previous",0);
        ResourceManifest chosen=valid(current);
        if(current!=0&&chosen==null){quarantine(current);current=previous;chosen=valid(current);put(state,"attempts",0);}
        if(state.has("restore")){
            quarantine(state.optLong("current",0));current=state.optLong("restore",0);chosen=valid(current);
            state.remove("restore");put(state,"pending",0);put(state,"attempts",0);previous=0;
        }else if(current!=0&&state.optInt("attempts",0)>=2){
            quarantine(current);current=previous;chosen=valid(current);previous=0;put(state,"attempts",0);
        }
        if(chosen==null){current=0;chosen=baseline;put(state,"attempts",0);}
        long pending=state.optLong("pending",0);
        if(pending>0){
            ResourceManifest next=isQuarantined(pending)?null:valid(pending);
            if(next!=null&&pending>current){previous=current;current=pending;chosen=next;put(state,"attempts",0);}
            else if(next==null)quarantine(pending);
            put(state,"pending",0);
        }
        put(state,"current",current);put(state,"previous",previous);save();
        snapshot=new Snapshot(this,chosen);
        try{pruneObjects();}catch(IOException ignored){/* Cache cleanup must not prevent a verified classroom opening. */}
        return snapshot;
    }
    InputStream open(String path)throws IOException{
        Snapshot current=snapshot;
        return (current==null?beginSession():current).open(path);
    }
    long currentVersion()throws IOException{
        Snapshot current=snapshot;
        return (current==null?beginSession():current).version();
    }
    synchronized long pendingVersion(){return state.optLong("pending",0);}
    synchronized boolean isQuarantined(long version){
        JSONArray list=state.optJSONArray("quarantine");if(list==null)return false;
        for(int i=0;i<list.length();i++)if(list.optLong(i,-1)==version)return true;return false;
    }
    private void quarantine(long version)throws IOException{
        if(version<=0||isQuarantined(version))return;
        JSONArray list=state.optJSONArray("quarantine");if(list==null)list=new JSONArray();
        list.put(version);
        // The durable highest accepted version also rejects older releases; the
        // diagnostic quarantine list only needs the most recent failures.
        if(list.length()>128){JSONArray recent=new JSONArray();for(int i=list.length()-128;i<list.length();i++)recent.put(list.optLong(i));list=recent;}
        put(state,"quarantine",list);
    }
    synchronized long highestVersion(){JSONObject values=state.optJSONObject("highest");return values==null?0:values.optLong(Integer.toString(contract),0);}
    synchronized void markBootStarted()throws IOException{
        if(bootStarted)return;
        beginSession();bootStarted=true;
        if(snapshot.version()>0){put(state,"attempts",state.optInt("attempts",0)+1);save();}
    }
    synchronized void markHealthy()throws IOException{
        if(!bootStarted||snapshot==null)return;
        put(state,"attempts",0);save();
    }
    void restorePrevious()throws IOException{
        beginSession();
        long previous;
        synchronized(this){previous=state.optLong("previous",0);}
        // Hashing a complete rollback version must not hold the state lock used
        // by foreground status reads and WebView resource requests.
        if(previous>0&&valid(previous)==null)previous=0;
        synchronized(this){put(state,"restore",previous);put(state,"pending",0);save();}
    }
    private ResourceManifest valid(long version){
        if(version==0)return baseline;
        if(isQuarantined(version))return null;
        try{
            ResourceManifest manifest=loadManifest(version,true);
            for(ResourceManifest.Entry entry:manifest.files.values())if(!available(entry))return null;
            return manifest;
        }catch(IOException|RuntimeException e){return null;}
    }
    private ResourceManifest loadManifest(long version,boolean completed)throws IOException{
        if(version==0)return baseline;
        File dir=releaseDirectory(version);
        byte[] raw=read(new File(dir,"manifest.json"),ResourceManifest.MAX_MANIFEST_BYTES);
        byte[] sig=read(new File(dir,"manifest.sig"),ResourceManifest.MAX_SIGNATURE_BYTES);
        if(completed&&!digest(raw).equals(new String(read(new File(dir,"complete"),64),StandardCharsets.US_ASCII)))throw new IOException("Incomplete resource manifest");
        ResourceManifest manifest=ResourceManifest.verify(raw,sig,keys,contract,apk);
        if(manifest.version!=version)throw new IOException("Resource directory version mismatch");
        return manifest;
    }
    private File releaseDirectory(long version)throws IOException{
        File dir=new File(releases,Long.toString(version));
        if(!dir.getCanonicalPath().equals(dir.getAbsolutePath()))throw new IOException("Invalid release directory");return dir;
    }
    private File object(String hash)throws IOException{
        if(!hash.matches("[a-f0-9]{64}"))throw new IOException("Invalid content hash");
        File result=new File(objects,hash);
        if(!result.getCanonicalPath().equals(result.getAbsolutePath()))throw new IOException("Invalid object path");return result;
    }
    private boolean inBase(ResourceManifest.Entry entry){
        ResourceManifest.Entry base=baseByHash.get(entry.sha256);return base!=null&&base.sizeBytes==entry.sizeBytes;
    }
    private boolean available(ResourceManifest.Entry entry)throws IOException{
        if(inBase(entry))return true;
        File file=object(entry.sha256);
        return file.isFile()&&file.length()==entry.sizeBytes&&digest(file).equals(entry.sha256);
    }
    private InputStream openEntry(ResourceManifest.Entry entry)throws IOException{
        if(inBase(entry))return assets.open(baseByHash.get(entry.sha256).path);
        // No fallback to the packaged path: mixing versions could expose deleted or stale code.
        File file=object(entry.sha256);
        if(!file.isFile()||file.length()!=entry.sizeBytes||!digest(file).equals(entry.sha256))throw new IOException("Active resource is damaged");
        return new FileInputStream(file);
    }
    long missingBytes(ResourceManifest manifest)throws IOException{
        long total=0;Set<String> seen=new HashSet<>();
        for(ResourceManifest.Entry entry:manifest.files.values())if(seen.add(entry.sha256)&&!available(entry))total+=entry.sizeBytes;
        return total;
    }
    private synchronized void requireNew(ResourceManifest manifest)throws IOException{
        if(isQuarantined(manifest.version))throw new IOException("Resource version is quarantined");
        if(manifest.version<highestVersion())throw new IOException("Refusing an older resource version");
        if(manifest.version==highestVersion()&&manifest.version!=state.optLong("pending",0))throw new IOException("Resource version already accepted");
        if(state.has("restore"))throw new IOException("Restore is pending; restart before downloading");
    }
    void stage(ResourceManifest supplied,byte[] signature,Downloader downloader)throws IOException{
        synchronized(downloadLock){
            beginSession();
            ResourceManifest manifest=ResourceManifest.verify(supplied.bytes(),signature,keys,contract,apk);
            requireNew(manifest);
            File directory=releaseDirectory(manifest.version);
            if(!directory.isDirectory()&&!directory.mkdirs())throw new IOException("Cannot create resource version");
            File manifestFile=new File(directory,"manifest.json");
            if(manifestFile.exists()&&!Arrays.equals(read(manifestFile,ResourceManifest.MAX_MANIFEST_BYTES),manifest.bytes()))throw new IOException("Resource versions are immutable");
            atomicWrite(manifestFile,manifest.bytes());atomicWrite(new File(directory,"manifest.sig"),signature);
            synchronized(this){
                requireNew(manifest);put(state,"downloading",manifest.version);save();
            }
            try{pruneObjects();}catch(IOException ignored){/* Space check below handles failed optional cleanup. */}
            long needed=missingBytes(manifest)+manifest.bytes().length+20L*1024*1024;
            if(root.getUsableSpace()<needed)throw new IOException("Not enough space for learning content update");
            for(ResourceManifest.Entry entry:manifest.files.values()){
                if(Thread.currentThread().isInterrupted())throw new IOException("Resource download cancelled");
                if(available(entry))continue;
                File temporary=new File(staging,entry.sha256+".tmp");
                try(InputStream input=downloader.open(entry.sha256);FileOutputStream output=new FileOutputStream(temporary)){
                    MessageDigest hash=sha256();byte[] buffer=new byte[32*1024];long size=0;int count;
                    while((count=input.read(buffer))!=-1){
                        if(Thread.currentThread().isInterrupted())throw new IOException("Resource download cancelled");
                        size+=count;if(size>entry.sizeBytes)throw new IOException("Resource exceeds declared size");
                        output.write(buffer,0,count);hash.update(buffer,0,count);
                    }
                    if(size!=entry.sizeBytes||!hex(hash.digest()).equals(entry.sha256))throw new IOException("Resource checksum mismatch");
                    output.getFD().sync();
                }catch(IOException|RuntimeException error){Files.deleteIfExists(temporary.toPath());throw error;}
                Files.move(temporary.toPath(),object(entry.sha256).toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
            }
            for(ResourceManifest.Entry entry:manifest.files.values())if(!available(entry))throw new IOException("Incomplete resource version");
            atomicWrite(new File(directory,"complete"),digest(manifest.bytes()).getBytes(StandardCharsets.US_ASCII));
            synchronized(this){
                requireNew(manifest);
                JSONObject highest=state.optJSONObject("highest");if(highest==null)highest=new JSONObject();
                put(highest,Integer.toString(contract),manifest.version);put(state,"highest",highest);
                put(state,"pending",manifest.version);state.remove("downloading");save();
            }
        }
    }
    /** Called during initial preparation or under downloadLock; never from a UI action. */
    private void pruneObjects()throws IOException{
        Set<String> retained=new HashSet<>();Set<Long> retainedVersions=new HashSet<>();
        long downloading;Snapshot active;
        synchronized(this){
            for(String field:new String[]{"current","previous","pending","restore"})retainedVersions.add(state.optLong(field,0));
            downloading=state.optLong("downloading",0);retainedVersions.add(downloading);
            active=snapshot;if(active!=null)retainedVersions.add(active.version());
        }
        if(active!=null)for(ResourceManifest.Entry entry:active.manifest.files.values())retained.add(entry.sha256);
        // Retention follows signed descriptors, not whole-version payload health:
        // one damaged object must not cause other live files to be collected.
        // stage holds downloadLock, and restore only selects an already-retained
        // previous version, so references cannot gain a new version during GC.
        for(long version:retainedVersions)try{
            ResourceManifest manifest=loadManifest(version,version!=downloading);
            for(ResourceManifest.Entry entry:manifest.files.values())retained.add(entry.sha256);
        }
            catch(IOException ignored){/* Invalid descriptors cannot retain arbitrary filesystem paths. */}
        File[] cached=objects.listFiles();if(cached==null)return;
        for(File file:cached){
            String hash=file.getName();
            if(hash.matches("[a-f0-9]{64}")&&!retained.contains(hash))Files.deleteIfExists(object(hash).toPath());
        }
        File[] versions=releases.listFiles();if(versions==null)return;
        for(File directory:versions){
            if(!directory.getName().matches("[1-9][0-9]{0,15}"))continue;
            long version;try{version=Long.parseLong(directory.getName());}catch(NumberFormatException ignored){continue;}
            if(retainedVersions.contains(version)||!directory.isDirectory()||!directory.equals(releaseDirectory(version)))continue;
            // Delete only update-owned filenames, never recursively traverse an unknown directory.
            for(String name:new String[]{"manifest.json","manifest.sig","complete","manifest.json.tmp","manifest.sig.tmp","complete.tmp"})
                Files.deleteIfExists(new File(directory,name).toPath());
            String[] remaining=directory.list();if(remaining!=null&&remaining.length==0)Files.deleteIfExists(directory.toPath());
        }
    }
    static byte[] read(File file,int max)throws IOException{
        try(InputStream input=new FileInputStream(file)){return read(input,max);}
    }
    private static void put(JSONObject object,String key,Object value)throws IOException{
        try{object.put(key,value);}catch(Exception e){throw new IOException("Invalid resource state value",e);}
    }
    static byte[] read(InputStream input,int max)throws IOException{
        ByteArrayOutputStream output=new ByteArrayOutputStream();byte[] buffer=new byte[8192];int count;
        while((count=input.read(buffer))!=-1){if(output.size()+count>max)throw new IOException("Resource response too large");output.write(buffer,0,count);}
        return output.toByteArray();
    }
    private static void atomicWrite(File file,byte[] bytes)throws IOException{
        File temporary=new File(file.getParentFile(),file.getName()+".tmp");
        try(FileOutputStream output=new FileOutputStream(temporary)){output.write(bytes);output.getFD().sync();}
        Files.move(temporary.toPath(),file.toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
    }
    static String digest(byte[] bytes){return hex(sha256().digest(bytes));}
    private static String digest(File file)throws IOException{
        MessageDigest hash=sha256();try(InputStream input=new FileInputStream(file)){byte[] buffer=new byte[32768];int count;while((count=input.read(buffer))!=-1)hash.update(buffer,0,count);}return hex(hash.digest());
    }
    private static MessageDigest sha256(){try{return MessageDigest.getInstance("SHA-256");}catch(Exception e){throw new IllegalStateException(e);}}
    private static String hex(byte[] bytes){StringBuilder result=new StringBuilder(bytes.length*2);for(byte b:bytes)result.append(String.format(Locale.ROOT,"%02x",b));return result.toString();}
}
