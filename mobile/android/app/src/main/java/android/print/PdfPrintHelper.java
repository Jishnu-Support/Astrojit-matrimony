package android.print;

import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import java.io.File;

/**
 * Renders any Android WebView PrintDocumentAdapter directly into a real multi-page A4 PDF file.
 * Placed in package android.print so LayoutResultCallback & WriteResultCallback constructors are accessible.
 */
public class PdfPrintHelper {
    public interface Callback {
        void onSuccess(File pdfFile);
        void onFailure(String errorMessage);
    }

    public static void renderToPdf(
            final PrintDocumentAdapter printAdapter,
            final File outputFile,
            final Callback callback
    ) {
        try {
            if (outputFile.getParentFile() != null && !outputFile.getParentFile().exists()) {
                outputFile.getParentFile().mkdirs();
            }
            if (outputFile.exists()) {
                outputFile.delete();
            }
            outputFile.createNewFile();

            final PrintAttributes attributes = new PrintAttributes.Builder()
                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                    .setResolution(new PrintAttributes.Resolution("astrojit_pdf", "PDF", 300, 300))
                    .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                    .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                    .build();

            printAdapter.onStart();
            printAdapter.onLayout(
                    null,
                    attributes,
                    new CancellationSignal(),
                    new PrintDocumentAdapter.LayoutResultCallback() {
                        @Override
                        public void onLayoutFinished(PrintDocumentInfo info, boolean changed) {
                            try {
                                final ParcelFileDescriptor pfd = ParcelFileDescriptor.open(
                                        outputFile,
                                        ParcelFileDescriptor.MODE_CREATE
                                                | ParcelFileDescriptor.MODE_TRUNCATE
                                                | ParcelFileDescriptor.MODE_WRITE_ONLY
                                );
                                printAdapter.onWrite(
                                        new PageRange[]{PageRange.ALL_PAGES},
                                        pfd,
                                        new CancellationSignal(),
                                        new PrintDocumentAdapter.WriteResultCallback() {
                                            @Override
                                            public void onWriteFinished(PageRange[] pages) {
                                                try { pfd.close(); } catch (Exception ignored) {}
                                                try { printAdapter.onFinish(); } catch (Exception ignored) {}
                                                if (outputFile.exists() && outputFile.length() > 0) {
                                                    callback.onSuccess(outputFile);
                                                } else {
                                                    callback.onFailure("Generated PDF was empty.");
                                                }
                                            }

                                            @Override
                                            public void onWriteFailed(CharSequence error) {
                                                try { pfd.close(); } catch (Exception ignored) {}
                                                try { printAdapter.onFinish(); } catch (Exception ignored) {}
                                                callback.onFailure(error != null ? error.toString() : "PDF write failed.");
                                            }
                                        }
                                );
                            } catch (Exception e) {
                                try { printAdapter.onFinish(); } catch (Exception ignored) {}
                                callback.onFailure(e.getMessage() != null ? e.getMessage() : "Could not open PDF file.");
                            }
                        }

                        @Override
                        public void onLayoutFailed(CharSequence error) {
                            try { printAdapter.onFinish(); } catch (Exception ignored) {}
                            callback.onFailure(error != null ? error.toString() : "PDF layout failed.");
                        }
                    },
                    null
            );
        } catch (Exception e) {
            callback.onFailure(e.getMessage() != null ? e.getMessage() : "PDF export error.");
        }
    }
}
