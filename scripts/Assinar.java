import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

/** Assina o APK com a chave deste computador e confere o resultado. Chamado por scripts/apk.ts. */
class Assinar {
    public static void main(String[] a) throws Exception {
        char[] pass = Files.readString(Path.of(a[3])).trim().toCharArray();
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream(a[2])) { ks.load(in, pass); }
        ApkSigner.SignerConfig key = new ApkSigner.SignerConfig.Builder("lifeos", (PrivateKey) ks.getKey("lifeos", pass), List.of((X509Certificate) ks.getCertificate("lifeos"))).build();
        new ApkSigner.Builder(List.of(key)).setInputApk(new File(a[0])).setOutputApk(new File(a[1]))
                .setMinSdkVersion(29).setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true).build().sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[1])).setMinCheckedPlatformVersion(29).build().verify();
        if (!r.isVerified()) throw new IllegalStateException("assinatura inválida: " + r.getErrors());
    }
}
