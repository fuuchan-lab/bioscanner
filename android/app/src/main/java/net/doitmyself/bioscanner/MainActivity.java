package net.doitmyself.bioscanner;

import android.widget.ImageView;

import androidx.annotation.NonNull;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** サイトを全画面で開く。設定は AndroidManifest.xml にある。 */
public class MainActivity extends LauncherActivity {
    @NonNull
    @Override
    protected ImageView.ScaleType getSplashImageScaleType() {
        return ImageView.ScaleType.CENTER;
    }
}
