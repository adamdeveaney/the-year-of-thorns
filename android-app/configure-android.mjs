import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const androidDir = path.join(__dirname, "android");

// 1. Force sensorLandscape orientation in AndroidManifest.xml
const manifestPath = path.join(androidDir, "app", "src", "main", "AndroidManifest.xml");
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, "utf8");
  if (!manifest.includes("android:screenOrientation")) {
    manifest = manifest.replace(
      /<activity([\s\S]*?android:name="\.MainActivity")/,
      '<activity\n            android:screenOrientation="sensorLandscape"$1'
    );
  }
  fs.writeFileSync(manifestPath, manifest, "utf8");
  console.log("Patched AndroidManifest.xml -> sensorLandscape");
}

// 2. Enable true immersive fullscreen + edge-to-edge display cutout support in MainActivity.java
const mainActPath = path.join(androidDir, "app", "src", "main", "java", "com", "yearofthorns", "game", "MainActivity.java");
const immersiveJava = `package com.yearofthorns.game;

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    private void hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }
}
`;
fs.mkdirSync(path.dirname(mainActPath), { recursive: true });
fs.writeFileSync(mainActPath, immersiveJava, "utf8");
console.log("Patched MainActivity.java -> immersive fullscreen + notch cutout support");

// 3. Bump versionCode from GITHUB_RUN_NUMBER so updates install cleanly over previous builds
const gradlePath = path.join(androidDir, "app", "build.gradle");
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, "utf8");
  const runNum = Math.max(1, parseInt(process.env.GITHUB_RUN_NUMBER || "1", 10) || 1);
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${100 + runNum}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "3.0.${runNum}"`);
  fs.writeFileSync(gradlePath, gradle, "utf8");
  console.log(`Patched build.gradle -> versionCode ${100 + runNum}, versionName 3.0.${runNum}`);
}
