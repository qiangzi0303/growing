package com.qiangzi0303.growing;

import static org.junit.Assert.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.*;
import org.json.*;
import org.junit.*;

public class ResourceUpdatesTest {
    private KeyPair pair;
    private Map<String,String> keys;
    private File root;
    private final Map<String,byte[]> assets = new LinkedHashMap<>();
    private final Map<String,byte[]> objects = new HashMap<>();
    private ResourceManifest base;
    private static byte[] bytes(String value) { return value.getBytes(StandardCharsets.UTF_8); }
    private static String text(InputStream input)throws IOException{try(InputStream stream=input){return new String(stream.readAllBytes(),StandardCharsets.UTF_8);}}
    private static String hash(byte[] data) throws Exception {
        StringBuilder result = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(data)) result.append(String.format("%02x", b));
        return result.toString();
    }
    private JSONArray files(Map<String,byte[]> contents) throws Exception {
        JSONArray result = new JSONArray();
        for (Map.Entry<String,byte[]> file : contents.entrySet()) {
            String sha = hash(file.getValue()); objects.put(sha,file.getValue());
            result.put(new JSONObject().put("path",file.getKey()).put("sha256",sha).put("sizeBytes",file.getValue().length));
        }
        return result;
    }
    private byte[] manifest(long version, Map<String,byte[]> contents) throws Exception {
        return bytes(new JSONObject().put("schemaVersion",1).put("resourceVersion",version)
            .put("shellContract",1).put("minApkVersionCode",100).put("keyId","test")
            .put("commit","0123456789012345678901234567890123456789").put("createdAt","2026-12-02T00:00:00Z").put("notes","test")
            .put("files",files(contents)).toString());
    }
    private byte[] sign(byte[] raw) throws Exception {
        Signature signer=Signature.getInstance("SHA256withRSA");signer.initSign(pair.getPrivate());signer.update(raw);return signer.sign();
    }
    private ResourceStore store() throws Exception {
        return new ResourceStore(root,base,path->{byte[] value=assets.get(path);if(value==null)throw new FileNotFoundException(path);return new ByteArrayInputStream(value);},keys,1,100);
    }
    private void stage(ResourceStore target,long version,Map<String,byte[]> contents) throws Exception {
        byte[] raw=manifest(version,contents),sig=sign(raw);
        target.stage(ResourceManifest.verify(raw,sig,keys,1,100),sig,sha->new ByteArrayInputStream(objects.get(sha)));
    }
    @Before public void setup() throws Exception {
        KeyPairGenerator generator=KeyPairGenerator.getInstance("RSA");generator.initialize(2048);pair=generator.generateKeyPair();
        keys=Collections.singletonMap("test",Base64.getEncoder().encodeToString(pair.getPublic().getEncoded()));
        java.nio.file.Path tempRoot=new File(System.getProperty("resource.test.root","../.nmai/tmp/resource-updates/android")).toPath();
        Files.createDirectories(tempRoot);root=Files.createTempDirectory(tempRoot,"resource-updates-test").toFile();
        assets.put("web/app-design/index.html",bytes("old lesson"));assets.put("web/cloud/index.html",bytes("login"));
        assets.put("web/deleted.html",bytes("old page"));
        base=ResourceManifest.baseline(bytes(new JSONObject().put("schemaVersion",1).put("files",files(assets)).toString()));
    }
    @After public void cleanup() throws Exception {
        try(java.util.stream.Stream<java.nio.file.Path> paths=Files.walk(root.toPath())){
            paths.sorted(Comparator.reverseOrder()).forEach(p->{try{Files.deleteIfExists(p);}catch(IOException e){throw new UncheckedIOException(e);}});
        }
    }
    @Test public void activeSnapshotRemainsReadableDuringStateUpdates() throws Exception {
        ResourceStore target=store();
        target.beginSession();
        java.util.concurrent.ExecutorService reader=java.util.concurrent.Executors.newSingleThreadExecutor();
        try {
            // Hold the state monitor as a concurrent state write would. Resource
            // serving and current-version display must use the fixed snapshot.
            synchronized(target) {
                java.util.concurrent.Future<String> result=reader.submit(()->
                    target.currentVersion()+":"+text(target.open("web/app-design/index.html")));
                assertEquals("0:old lesson",result.get(2,java.util.concurrent.TimeUnit.SECONDS));
            }
        } finally {
            reader.shutdownNow();
            assertTrue(reader.awaitTermination(5,java.util.concurrent.TimeUnit.SECONDS));
        }
    }
    @Test public void cacheCleanupDoesNotBlockForegroundStateOperations() throws Exception {
        ResourceStore target=store();target.beginSession();target.markBootStarted();
        java.util.concurrent.CountDownLatch cleanupStarted=new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.CountDownLatch finishCleanup=new java.util.concurrent.CountDownLatch(1);
        // A deliberately slow directory listing represents real filesystem work,
        // without timing a large disk or adding test hooks to the production API.
        File slowObjects=new File(root,"objects") {
            @Override public File[] listFiles() {
                cleanupStarted.countDown();
                try { if(!finishCleanup.await(10,java.util.concurrent.TimeUnit.SECONDS))throw new AssertionError("Cleanup was not released"); }
                catch(InterruptedException e){Thread.currentThread().interrupt();throw new AssertionError(e);}
                return super.listFiles();
            }
        };
        java.lang.reflect.Field objectsField=ResourceStore.class.getDeclaredField("objects");
        objectsField.setAccessible(true);objectsField.set(target,slowObjects);
        java.util.concurrent.ExecutorService workers=java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            java.util.concurrent.Future<?> download=workers.submit(()->{try{stage(target,1,assets);}catch(Exception e){throw new RuntimeException(e);}});
            assertTrue("Download must reach cache cleanup",cleanupStarted.await(5,java.util.concurrent.TimeUnit.SECONDS));
            java.util.concurrent.Future<Long> foreground=workers.submit(()->{target.markHealthy();target.markBootStarted();return target.pendingVersion();});
            assertEquals(Long.valueOf(0),foreground.get(2,java.util.concurrent.TimeUnit.SECONDS));
            finishCleanup.countDown();download.get(5,java.util.concurrent.TimeUnit.SECONDS);
            assertEquals(1,target.pendingVersion());
        } finally {
            finishCleanup.countDown();workers.shutdownNow();
            assertTrue(workers.awaitTermination(5,java.util.concurrent.TimeUnit.SECONDS));
        }
    }
    @Test public void signatureCompatibilityAndFrozenPathsAreEnforced() throws Exception {
        byte[] raw=manifest(1,assets),sig=sign(raw);
        assertEquals(1,ResourceManifest.verify(raw,sig,keys,1,100).version);
        assertThrows(IOException.class,()->ResourceManifest.verify(raw,sig,keys,2,100));
        assertThrows(IOException.class,()->ResourceManifest.verify(raw,sig,keys,1,99));
        byte[] altered=raw.clone();altered[altered.length-2]^=1;
        assertThrows(IOException.class,()->ResourceManifest.verify(altered,sig,keys,1,100));
        for(String bad:Arrays.asList("web/../escape","web/cloud/sync-core.js","web//x","web/%2e%2e/x","native.dex","web/.env","web/a.DEX","web/\u0080x","web/\uD83D\uDE00.png")){
            Map<String,byte[]> invalid=new LinkedHashMap<>(assets);invalid.put(bad,bytes("x"));
            byte[] body=manifest(2,invalid);assertThrows(IOException.class,()->ResourceManifest.verify(body,sign(body),keys,1,100));
        }
    }
    @Test public void createdAtAcceptsExplicitIsoDatesAndNanosecondPrecision() throws Exception {
        List<String> valid=new ArrayList<>(Arrays.asList(
            "2026-12-02T00:00:00Z", "2026-12-02T23:59:59+08:00", "2026-12-02T00:00:00-05:30",
            "2026-12-02T00:00:00+00:00", "2026-12-02T00:00:00-00:00",
            "2024-02-29T12:34:56Z", "2000-02-29T12:34:56Z",
            "0001-01-01T00:00:00+18:00", "9999-12-31T23:59:59-18:00",
            "2026-12-02T12:34:56+17:59", "2026-12-02T12:34:56-17:59"));
        for(int digits=1;digits<=9;digits++){
            valid.add("2026-12-02T12:34:56."+"123456789".substring(0,digits)+"Z");
            valid.add("2026-12-02T12:34:56."+"123456789".substring(0,digits)+"+05:45");
        }
        JSONObject body=new JSONObject(new String(manifest(1,assets),StandardCharsets.UTF_8));
        for(String createdAt:valid){
            byte[] raw=bytes(body.put("createdAt",createdAt).toString());
            assertEquals(createdAt,1,ResourceManifest.verify(raw,sign(raw),keys,1,100).version);
        }
    }
    @Test public void createdAtRejectsAmbiguousNormalizedAndInvalidDates() throws Exception {
        JSONObject body=new JSONObject(new String(manifest(1,assets),StandardCharsets.UTF_8));
        for(Object createdAt:Arrays.asList(
                JSONObject.NULL, 123, "", "2026-12-02", "2026-12-02T12:34:56", "2026-12-02T12:34:56.123",
                "2026-12-02 12:34:56Z", "2026-12-02t12:34:56Z", "2026-12-02T12:34:56z",
                "20261202T123456Z", "2026-W49-3T12:34:56Z", "2026-336T12:34:56Z",
                "2026-12-02T12:34Z", "2026-12-02T12:34:56.Z", "2026-12-02T12:34:56,123Z",
                "2026-12-02T12:34:56.1234567890Z", "2026-12-02T12:34:56+08",
                "2026-12-02T12:34:56+0800", "2026-12-02T12:34:56+08:00:00",
                "2026-12-02T12:34:56+18:01", "2026-12-02T12:34:56-18:01",
                "2026-12-02T12:34:56+19:00", "2026-12-02T12:34:56-24:00", "2026-12-02T12:34:56+01:60",
                "2026-02-29T12:34:56Z", "1900-02-29T12:34:56Z", "2100-02-29T12:34:56Z",
                "2026-04-31T12:34:56Z", "2026-00-01T12:34:56Z", "2026-13-01T12:34:56Z",
                "2026-12-00T12:34:56Z", "2026-12-32T12:34:56Z", "2026-12-02T24:00:00Z",
                "2026-12-02T23:60:00Z", "2016-12-31T23:59:60Z", "2016-12-31T23:59:60+00:00",
                "0000-01-01T00:00:00Z", "+010000-01-01T00:00:00Z", "-0001-01-01T00:00:00Z",
                "2026-1-02T12:34:56Z", "2026-12-02T1:34:56Z", "\uFF12\uFF10\uFF12\uFF16-12-02T12:34:56Z",
                " 2026-12-02T12:34:56Z", "2026-12-02T12:34:56Z ", "2026-12-02T12:34:56Z\n")){
            byte[] raw=bytes(body.put("createdAt",createdAt).toString());
            assertThrows(String.valueOf(createdAt),IOException.class,()->ResourceManifest.verify(raw,sign(raw),keys,1,100));
        }
        body.remove("createdAt");byte[] missing=bytes(body.toString());
        assertThrows(IOException.class,()->ResourceManifest.verify(missing,sign(missing),keys,1,100));
    }
    @Test public void invalidManifestNumbersDuplicatesAndOversizeAreRejected() throws Exception {
        JSONObject body=new JSONObject(new String(manifest(1,assets),StandardCharsets.UTF_8));
        body.put("resourceVersion","1");byte[] raw=bytes(body.toString());
        assertThrows(IOException.class,()->ResourceManifest.verify(raw,sign(raw),keys,1,100));
        body.put("resourceVersion",1);body.getJSONArray("files").put(body.getJSONArray("files").getJSONObject(0));
        byte[] duplicate=bytes(body.toString());assertThrows(IOException.class,()->ResourceManifest.verify(duplicate,sign(duplicate),keys,1,100));
        body.put("files",files(assets));body.getJSONArray("files").getJSONObject(0).put("sizeBytes",26*1024*1024);
        byte[] large=bytes(body.toString());assertThrows(IOException.class,()->ResourceManifest.verify(large,sign(large),keys,1,100));
    }
    @Test public void onlyChangedFilesDownloadAndSwitchOccursOnNextSession() throws Exception {
        ResourceStore first=store();assertEquals(0,first.beginSession().version());
        Map<String,byte[]> next=new LinkedHashMap<>(assets);next.put("web/app-design/index.html",bytes("new lesson"));next.remove("web/deleted.html");
        byte[] raw=manifest(1,next),sig=sign(raw);ResourceManifest m=ResourceManifest.verify(raw,sig,keys,1,100);
        assertEquals(bytes("new lesson").length,first.missingBytes(m));
        List<String> requested=new ArrayList<>();
        first.stage(m,sig,sha->{requested.add(sha);return new ByteArrayInputStream(objects.get(sha));});
        assertEquals(1,requested.size());assertEquals(0,first.beginSession().version());
        assertEquals("old lesson",text(first.open("web/app-design/index.html")));
        ResourceStore second=store();assertEquals(1,second.beginSession().version());
        assertNull(second.open("web/deleted.html"));
        assertEquals("new lesson",text(second.open("web/app-design/index.html")));
        second.markBootStarted();second.markHealthy();assertEquals(1,store().beginSession().version());
    }
    @Test public void failedDownloadsCannotActivateAndCompletedObjectsAreReused() throws Exception {
        ResourceStore first=store();first.beginSession();
        Map<String,byte[]> next=new LinkedHashMap<>(assets);next.put("web/a.js",bytes("first"));next.put("web/b.js",bytes("second"));
        byte[] raw=manifest(1,next),sig=sign(raw);ResourceManifest m=ResourceManifest.verify(raw,sig,keys,1,100);
        int[] count={0};
        assertThrows(IOException.class,()->first.stage(m,sig,sha->{if(++count[0]==2)throw new IOException("offline");return new ByteArrayInputStream(objects.get(sha));}));
        assertEquals(0,store().beginSession().version());
        assertEquals(bytes("second").length,first.missingBytes(m));
        assertThrows(IOException.class,()->first.stage(m,sig,sha->new ByteArrayInputStream(bytes("tampered"))));
        first.stage(m,sig,sha->new ByteArrayInputStream(objects.get(sha)));
        assertEquals(1,store().beginSession().version());
    }
    @Test public void actualFailedBootsRollbackAndQuarantineButLoginOnlyDoesNot() throws Exception {
        ResourceStore first=store();stage(first,1,assets);
        assertEquals(1,store().beginSession().version());assertEquals(1,store().beginSession().version());
        ResourceStore boot1=store();boot1.beginSession();boot1.markBootStarted();boot1.markBootStarted();
        ResourceStore boot2=store();assertEquals(1,boot2.beginSession().version());boot2.markBootStarted();
        ResourceStore recovered=store();assertEquals(0,recovered.beginSession().version());assertTrue(recovered.isQuarantined(1));
        byte[] raw=manifest(1,assets),sig=sign(raw);
        assertThrows(IOException.class,()->recovered.stage(ResourceManifest.verify(raw,sig,keys,1,100),sig,sha->new ByteArrayInputStream(objects.get(sha))));
        stage(recovered,2,assets);assertEquals(2,store().beginSession().version());
    }
    @Test public void manualRestoreIsDeferredAndDoesNotEraseUnrelatedData() throws Exception {
        File userData=new File(root.getParentFile(),root.getName()+"-learning.json");Files.write(userData.toPath(),bytes("scores"));
        try{
            ResourceStore first=store();stage(first,1,assets);ResourceStore live=store();live.beginSession();live.markBootStarted();live.markHealthy();
            Map<String,byte[]> next=new LinkedHashMap<>(assets);next.put("web/a.js",bytes("new"));stage(live,2,next);
            ResourceStore second=store();assertEquals(2,second.beginSession().version());second.markBootStarted();second.markHealthy();
            second.restorePrevious();assertEquals(2,second.currentVersion());assertEquals(1,store().beginSession().version());
            assertEquals("scores",new String(Files.readAllBytes(userData.toPath()),StandardCharsets.UTF_8));
        }finally{Files.deleteIfExists(userData.toPath());}
    }
    @Test public void tamperedObjectFallsBackAsWholeVersionAndBackupStateRecovers() throws Exception {
        Map<String,byte[]> next=new LinkedHashMap<>(assets);next.put("web/a.js",bytes("new"));stage(store(),1,next);
        Files.write(new File(root,"objects/"+hash(bytes("new"))).toPath(),bytes("bad"));
        ResourceStore recovered=store();assertEquals(0,recovered.beginSession().version());
        stage(recovered,2,assets);ResourceStore live=store();live.beginSession();live.markBootStarted();live.markHealthy();
        Files.write(new File(root,"state.json").toPath(),bytes("broken"));
        assertEquals(2,store().beginSession().version());
    }
    private ResourceUpdater.Config config(boolean enabled)throws Exception{
        return ResourceUpdater.Config.parse(bytes(new JSONObject().put("enabled",enabled).put("origin","https://learn.test")
            .put("shellContract",1).put("channel","stable").put("publicKeys",new JSONObject(keys)).toString()));
    }
    private static final class FakeConnection extends HttpURLConnection {
        final byte[] body;final int status;final String encoding;boolean disconnected;
        FakeConnection(URL url,int status,byte[] body,String encoding){super(url);this.status=status;this.body=body;this.encoding=encoding;}
        @Override public void disconnect(){disconnected=true;}
        @Override public boolean usingProxy(){return false;}
        @Override public void connect(){}
        @Override public int getResponseCode(){return status;}
        @Override public InputStream getInputStream(){return new ByteArrayInputStream(body);}
        @Override public String getHeaderField(String name){return "Content-Encoding".equalsIgnoreCase(name)?encoding:null;}
    }
    @Test public void publicTransportVerifiesManifestAndUsesOnlyMissingSameOriginObjects()throws Exception{
        ResourceStore target=store();target.beginSession();
        Map<String,byte[]> next=new LinkedHashMap<>(assets);next.put("web/new.js",bytes("new script"));
        byte[] raw=manifest(3,next),sig=sign(raw);
        Map<String,byte[]> responses=new HashMap<>();
        responses.put("/updates/resources/latest",bytes("{\"resourceVersion\":3,\"manifestUrl\":\"/updates/resources/manifests/3.json\",\"signatureUrl\":\"/updates/resources/manifests/3.sig\"}"));
        responses.put("/updates/resources/manifests/3.json",raw);responses.put("/updates/resources/manifests/3.sig",sig);
        responses.put("/updates/resources/files/"+hash(bytes("new script")),bytes("new script"));
        List<FakeConnection> requested=new ArrayList<>();
        ResourceUpdater updater=new ResourceUpdater(target,config(true),100,url->{
            assertEquals("learn.test",url.getHost());assertTrue(responses.containsKey(url.getPath()));
            FakeConnection connection=new FakeConnection(url,200,responses.get(url.getPath()),null);requested.add(connection);return connection;
        });
        ResourceUpdater.Update update=updater.check();assertEquals(3,update.version);assertEquals(bytes("new script").length,update.downloadBytes);
        assertThrows(IOException.class,()->updater.download(update,()->false));assertEquals(3,requested.size());
        int[] policyChecks={0};assertThrows(IOException.class,()->updater.download(update,()->++policyChecks[0]<=2));
        assertEquals(0,target.pendingVersion());requested.remove(requested.size()-1);
        updater.download(update);assertEquals(4,requested.size());assertEquals(0,target.currentVersion());assertEquals(3,target.pendingVersion());
        for(FakeConnection connection:requested){assertFalse(connection.getInstanceFollowRedirects());assertTrue(connection.disconnected);assertNull(connection.getRequestProperty("Authorization"));}
        assertNull(updater.check());
        assertEquals(3,store().beginSession().version());
    }
    @Test public void transportRejectsForeignPointersRedirectsAndBadSignatures()throws Exception{
        ResourceStore target=store();
        ResourceUpdater foreign=new ResourceUpdater(target,config(true),100,url->new FakeConnection(url,200,bytes("{\"resourceVersion\":2,\"manifestUrl\":\"https://evil.test/a.json\",\"signatureUrl\":\"/updates/resources/manifests/2.sig\"}"),null));
        assertThrows(IOException.class,foreign::check);
        ResourceUpdater redirect=new ResourceUpdater(target,config(true),100,url->new FakeConnection(url,302,bytes(""),null));
        assertThrows(IOException.class,redirect::check);
        ResourceUpdater none=new ResourceUpdater(target,config(true),100,url->new FakeConnection(url,204,bytes(""),null));
        assertNull(none.check());
        ResourceUpdater disabled=new ResourceUpdater(target,config(false),100,url->{throw new AssertionError("Disabled updater made network request");});
        assertNull(disabled.check());
        for(String origin:new String[]{"http://learn.test","https://user:pass@learn.test","https://learn.test/path","https://learn.test?x=1"}){
            byte[] value=bytes(new JSONObject().put("enabled",true).put("origin",origin).put("shellContract",1).put("channel","stable").put("publicKeys",new JSONObject(keys)).toString());
            assertThrows(IOException.class,()->ResourceUpdater.Config.parse(value));
        }
    }
    @Test public void incompatibleNewApkFallsBackToItsOwnBaseWithoutLoadingOldDynamicFiles()throws Exception{
        Map<String,byte[]> next=new LinkedHashMap<>(assets);next.put("web/new.js",bytes("old contract"));stage(store(),1,next);
        ResourceStore changedShell=new ResourceStore(root,base,path->new ByteArrayInputStream(assets.get(path)),keys,2,101);
        assertEquals(0,changedShell.beginSession().version());assertNull(changedShell.open("web/new.js"));
    }
    @Test public void supersedingAnInterruptedDownloadReclaimsOnlyItsUnreferencedObjects()throws Exception{
        ResourceStore target=store();target.beginSession();
        Map<String,byte[]> failed=new LinkedHashMap<>(assets);failed.put("web/a.js",bytes("partial old"));failed.put("web/b.js",bytes("missing"));
        byte[] raw=manifest(1,failed),sig=sign(raw);int[] calls={0};
        assertThrows(IOException.class,()->target.stage(ResourceManifest.verify(raw,sig,keys,1,100),sig,sha->{
            if(++calls[0]==2)throw new IOException("offline");return new ByteArrayInputStream(objects.get(sha));
        }));
        File partial=new File(root,"objects/"+hash(bytes("partial old")));assertTrue(partial.isFile());
        store().beginSession();assertTrue(partial.isFile());
        stage(target,2,assets);assertFalse(partial.exists());assertEquals(2,store().beginSession().version());
    }
    @Test public void cleanupKeepsActiveSnapshotFilesEvenWhenAnotherFileIsDamaged()throws Exception{
        Map<String,byte[]> first=new LinkedHashMap<>(assets);
        first.put("web/a.js",bytes("damaged later"));first.put("web/b.js",bytes("still needed"));
        stage(store(),1,first);
        ResourceStore live=store();assertEquals(1,live.beginSession().version());
        Files.write(new File(root,"objects/"+hash(bytes("damaged later"))).toPath(),bytes("bad"));
        stage(live,2,assets);
        assertEquals(1,live.currentVersion());
        assertEquals("still needed",text(live.open("web/b.js")));
        assertEquals(2,live.pendingVersion());
    }
    @Test public void newerApkWithSameContractStartsFromItsNewBundledClassroom()throws Exception{
        Map<String,byte[]> next=new LinkedHashMap<>(assets);next.put("web/app-design/index.html",bytes("old downloaded page"));stage(store(),1,next);
        ResourceStore old=store();old.beginSession();old.markBootStarted();old.markHealthy();
        assets.put("web/app-design/index.html",bytes("new APK page"));
        ResourceManifest newerBase=ResourceManifest.baseline(bytes(new JSONObject().put("schemaVersion",1).put("files",files(assets)).toString()));
        ResourceStore newer=new ResourceStore(root,newerBase,path->new ByteArrayInputStream(assets.get(path)),keys,1,101);
        assertEquals(0,newer.beginSession().version());assertEquals("new APK page",text(newer.open("web/app-design/index.html")));
        assertEquals(1,newer.highestVersion());
    }
}
