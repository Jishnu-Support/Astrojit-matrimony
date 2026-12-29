package in.co.astrojit.app;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PdfPrintHelper;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    // Keep reference to offscreen print WebView so GC doesn't collect it before PrintManager finishes
    private WebView activePrintWebView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.addJavascriptInterface(new AndroidPrintBridge(webView), "AndroidPrint");
            webView.addJavascriptInterface(new AndroidSecurityBridge(), "AndroidSecurity");
            webView.addJavascriptInterface(new AndroidShareBridge(), "AndroidShare");
            webView.addJavascriptInterface(new AndroidLocationBridge(), "AndroidLocation");
        }

        // Request coarse/fine location permission once so Daily Panchangam detects user's real city
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION},
                    1001
            );
        }
    }

    private class AndroidLocationBridge {
        @JavascriptInterface
        public String getLastKnownLocation() {
            try {
                boolean hasCoarse = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_COARSE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED;
                boolean hasFine = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_FINE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED;
                if (!hasCoarse && !hasFine) return "";

                LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
                if (lm == null) return "";

                Location best = null;
                for (String provider : lm.getProviders(true)) {
                    try {
                        Location l = lm.getLastKnownLocation(provider);
                        if (l == null) continue;
                        if (best == null || l.getAccuracy() < best.getAccuracy()) {
                            best = l;
                        }
                    } catch (SecurityException ignored) {
                    }
                }
                if (best != null) {
                    return best.getLatitude() + "," + best.getLongitude();
                }
            } catch (Exception ignored) {
            }
            return "";
        }
    }

    private class AndroidShareBridge {
        @JavascriptInterface
        public void openExternal(final String url) {
            if (url == null || url.trim().isEmpty()) return;
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url.trim()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception ignored) {
                    // Fallback ignored
                }
            });
        }

        @JavascriptInterface
        public void shareText(final String title, final String text) {
            if (text == null || text.trim().isEmpty()) return;
            runOnUiThread(() -> {
                try {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("text/plain");
                    if (title != null && !title.trim().isEmpty()) {
                        sendIntent.putExtra(Intent.EXTRA_SUBJECT, title.trim());
                    }
                    sendIntent.putExtra(Intent.EXTRA_TEXT, text);
                    Intent chooser = Intent.createChooser(sendIntent, title != null && !title.isEmpty() ? title : "Share via Astrojit");
                    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(chooser);
                } catch (Exception ignored) {
                    // Fallback ignored
                }
            });
        }

        @JavascriptInterface
        public void openWhatsApp(final String text, final String phone) {
            runOnUiThread(() -> {
                String safeText = text != null ? text : "";
                String cleanPhone = phone != null ? phone.replaceAll("[^0-9]", "") : "";

                // If no specific phone number (broadcast/share to any contact/group), use native ACTION_SEND
                // directly to WhatsApp so long Tamil/Unicode Rasi Palan messages NEVER hit wa.me's URL length 4xx error!
                if (cleanPhone.isEmpty()) {
                    for (String pkg : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
                        try {
                            Intent waIntent = new Intent(Intent.ACTION_SEND);
                            waIntent.setType("text/plain");
                            waIntent.setPackage(pkg);
                            waIntent.putExtra(Intent.EXTRA_TEXT, safeText);
                            waIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(waIntent);
                            return;
                        } catch (Exception ignored) {
                            // Try next WhatsApp package or fallback to chooser
                        }
                    }
                    shareText("Astrojit WhatsApp", safeText);
                    return;
                }

                try {
                    String encoded = Uri.encode(safeText);
                    String waUrl = "https://wa.me/" + cleanPhone + "?text=" + encoded;
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(waUrl));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception e) {
                    shareText("Astrojit", safeText);
                }
            });
        }
    }

    private class AndroidSecurityBridge {
        @JavascriptInterface
        public void setSecure(final boolean enabled) {
            runOnUiThread(() -> {
                if (enabled) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            });
        }
    }

    private class AndroidPrintBridge {
        private final WebView mainWebView;
        private final StringBuilder htmlChunks = new StringBuilder();
        private String pendingJobTitle = "Astrojit_Document";

        AndroidPrintBridge(WebView webView) {
            this.mainWebView = webView;
        }

        @JavascriptInterface
        public void print(final String jobTitle) {
            runOnUiThread(() -> {
                PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                if (printManager == null) return;
                String safeTitle = (jobTitle == null || jobTitle.trim().isEmpty())
                        ? "Astrojit_Report"
                        : jobTitle.trim();
                PrintDocumentAdapter adapter = mainWebView.createPrintDocumentAdapter(safeTitle);
                PrintAttributes attributes = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                        .build();
                printManager.print(safeTitle, adapter, attributes);
            });
        }

        @JavascriptInterface
        public void startPrintHtml(final String jobTitle) {
            synchronized (htmlChunks) {
                htmlChunks.setLength(0);
                pendingJobTitle = (jobTitle == null || jobTitle.trim().isEmpty())
                        ? "Astrojit_Document"
                        : jobTitle.trim();
            }
        }

        @JavascriptInterface
        public void appendPrintHtml(final String chunk) {
            if (chunk == null) return;
            synchronized (htmlChunks) {
                htmlChunks.append(chunk);
            }
        }

        @JavascriptInterface
        public void finishPrintHtml() {
            final String title;
            final String fullHtml;
            synchronized (htmlChunks) {
                title = pendingJobTitle;
                fullHtml = htmlChunks.toString();
                htmlChunks.setLength(0);
            }
            printHtml(title, fullHtml);
        }

        @JavascriptInterface
        public void finishDownloadPdf() {
            final String title;
            final String fullHtml;
            synchronized (htmlChunks) {
                title = pendingJobTitle;
                fullHtml = htmlChunks.toString();
                htmlChunks.setLength(0);
            }
            downloadPdfHtml(title, fullHtml);
        }

        private WebView createAttachedPrintWebView() {
            ViewGroup root = findViewById(android.R.id.content);
            if (activePrintWebView != null && activePrintWebView.getParent() instanceof ViewGroup) {
                ((ViewGroup) activePrintWebView.getParent()).removeView(activePrintWebView);
                try { activePrintWebView.destroy(); } catch (Exception ignored) {}
            }
            WebView printWebView = new WebView(MainActivity.this);
            printWebView.getSettings().setJavaScriptEnabled(false);
            printWebView.getSettings().setAllowFileAccess(true);
            printWebView.getSettings().setLoadsImagesAutomatically(true);
            printWebView.setAlpha(0f);
            printWebView.setFocusable(false);
            printWebView.setClickable(false);
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(794, 1123);
            if (root != null) {
                root.addView(printWebView, 0, lp);
            }
            activePrintWebView = printWebView;
            return printWebView;
        }

        private String savePdfToPublicDownloads(File sourcePdf, String fileName) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                    values.put(MediaStore.Downloads.MIME_TYPE, "application/pdf");
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Astrojit");
                    ContentResolver resolver = getContentResolver();
                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri != null) {
                        try (InputStream in = new FileInputStream(sourcePdf);
                             OutputStream out = resolver.openOutputStream(uri)) {
                            if (out != null) {
                                byte[] buf = new byte[8192];
                                int len;
                                while ((len = in.read(buf)) > 0) {
                                    out.write(buf, 0, len);
                                }
                                out.flush();
                                return "Downloads/Astrojit/" + fileName;
                            }
                        }
                    }
                } else {
                    File dlDir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Astrojit");
                    if (!dlDir.exists()) dlDir.mkdirs();
                    File dest = new File(dlDir, fileName);
                    try (InputStream in = new FileInputStream(sourcePdf);
                         OutputStream out = new FileOutputStream(dest)) {
                        byte[] buf = new byte[8192];
                        int len;
                        while ((len = in.read(buf)) > 0) {
                            out.write(buf, 0, len);
                        }
                        out.flush();
                        return "Downloads/Astrojit/" + fileName;
                    }
                }
            } catch (Exception ignored) {
            }
            return null;
        }

        private void openOrSharePdf(File pdfFile, String savedLabel) {
            try {
                Uri contentUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        pdfFile
                );
                Toast.makeText(
                        MainActivity.this,
                        savedLabel != null ? "PDF saved: " + savedLabel : "PDF ready",
                        Toast.LENGTH_LONG
                ).show();

                Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                viewIntent.setDataAndType(contentUri, "application/pdf");
                viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    startActivity(Intent.createChooser(viewIntent, "Open PDF"));
                } catch (Exception noViewer) {
                    Intent shareIntent = new Intent(Intent.ACTION_SEND);
                    shareIntent.setType("application/pdf");
                    shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                    shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(Intent.createChooser(shareIntent, "Share PDF"));
                }
            } catch (Exception e) {
                Toast.makeText(MainActivity.this, "PDF saved to Downloads/Astrojit", Toast.LENGTH_LONG).show();
            }
        }

        /**
         * Renders isolated HTML into a real multi-page A4 .pdf file, saves to Downloads/Astrojit/,
         * and opens it in the phone's PDF viewer (or Share sheet).
         */
        @JavascriptInterface
        public void downloadPdfHtml(final String jobTitle, final String htmlContent) {
            runOnUiThread(() -> {
                if (htmlContent == null || htmlContent.trim().isEmpty()) {
                    print(jobTitle);
                    return;
                }
                final String baseTitle = (jobTitle == null || jobTitle.trim().isEmpty())
                        ? "Astrojit_Document"
                        : jobTitle.trim().replaceAll("[^a-zA-Z0-9._-]+", "_");
                final String fileName = baseTitle.endsWith(".pdf") ? baseTitle : (baseTitle + ".pdf");
                final File cachePdf = new File(new File(getCacheDir(), "pdfs"), fileName);

                Toast.makeText(MainActivity.this, "Generating PDF...", Toast.LENGTH_SHORT).show();
                final WebView printWebView = createAttachedPrintWebView();
                final boolean[] startedFlag = { false };

                final Runnable launchExport = () -> {
                    if (startedFlag[0]) return;
                    startedFlag[0] = true;
                    PrintDocumentAdapter adapter = printWebView.createPrintDocumentAdapter(baseTitle);
                    PdfPrintHelper.renderToPdf(adapter, cachePdf, new PdfPrintHelper.Callback() {
                        @Override
                        public void onSuccess(File pdfFile) {
                            String savedPath = savePdfToPublicDownloads(pdfFile, fileName);
                            runOnUiThread(() -> openOrSharePdf(pdfFile, savedPath));
                        }

                        @Override
                        public void onFailure(String errorMessage) {
                            // Automatic fallback to native PrintManager so user is never stuck
                            runOnUiThread(() -> {
                                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                                if (pm != null) {
                                    PrintDocumentAdapter fallbackAdapter = printWebView.createPrintDocumentAdapter(baseTitle);
                                    PrintAttributes attrs = new PrintAttributes.Builder()
                                            .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                            .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                                            .build();
                                    pm.print(baseTitle, fallbackAdapter, attrs);
                                }
                            });
                        }
                    });
                };

                printWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        view.postDelayed(launchExport, 450);
                    }
                });

                printWebView.loadDataWithBaseURL("https://astrojit.co.in/", htmlContent, "text/html", "UTF-8", null);
                printWebView.postDelayed(launchExport, 3000);
            });
        }

        /**
         * Prints an isolated HTML document (e.g. from printHelper.js's #astrojit-print-frame)
         * using a Window-attached A4 invisible WebView so Android PrintManager works on every OEM.
         */
        @JavascriptInterface
        public void printHtml(final String jobTitle, final String htmlContent) {
            runOnUiThread(() -> {
                if (htmlContent == null || htmlContent.trim().isEmpty()) {
                    print(jobTitle);
                    return;
                }
                final String safeTitle = (jobTitle == null || jobTitle.trim().isEmpty())
                        ? "Astrojit_Document"
                        : jobTitle.trim();

                final WebView printWebView = createAttachedPrintWebView();
                final boolean[] printedFlag = { false };
                final Runnable launchPrint = () -> {
                    if (printedFlag[0]) return;
                    printedFlag[0] = true;
                    PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    if (printManager == null) return;
                    PrintDocumentAdapter adapter = printWebView.createPrintDocumentAdapter(safeTitle);
                    PrintAttributes attributes = new PrintAttributes.Builder()
                            .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                            .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                            .build();
                    printManager.print(safeTitle, adapter, attributes);
                };

                printWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        view.postDelayed(launchPrint, 450);
                    }
                });

                printWebView.loadDataWithBaseURL("https://astrojit.co.in/", htmlContent, "text/html", "UTF-8", null);
                printWebView.postDelayed(launchPrint, 3000);
            });
        }
    }
}
