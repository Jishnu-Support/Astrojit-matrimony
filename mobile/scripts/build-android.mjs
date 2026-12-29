import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mobileDir = path.resolve(__dirname, '..');
const androidDir = path.join(mobileDir, 'android');
const outDir = path.join(mobileDir, 'release-output');

const target = (process.argv[2] || 'apk').toLowerCase();

const sdkDir = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
if (!fs.existsSync(sdkDir)) {
  throw new Error(`Android SDK not found. Set ANDROID_HOME or install Android SDK at ${sdkDir}`);
}

function resolveJavaHome() {
  const candidates = [
    process.env.JAVA_HOME,
    'C:\\Program Files\\Android\\Android Studio\\jbr',
    'C:\\Program Files\\Java\\jdk-24',
    'C:\\Program Files\\Java\\jdk-21',
    'C:\\Program Files\\Java\\jdk-17',
  ].filter(Boolean);

  // Also scan C:\Program Files\Java for any jdk-* folder
  const javaBase = 'C:\\Program Files\\Java';
  if (fs.existsSync(javaBase)) {
    for (const entry of fs.readdirSync(javaBase)) {
      candidates.push(path.join(javaBase, entry));
    }
  }

  for (const dir of candidates) {
    const javaExe = path.join(dir, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
    if (fs.existsSync(javaExe)) return dir;
  }
  return process.env.JAVA_HOME || '';
}

const javaHome = resolveJavaHome();

// Ensure android/local.properties points to the local Android SDK
const localPropsPath = path.join(androidDir, 'local.properties');
const escapedSdk = sdkDir.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
fs.writeFileSync(localPropsPath, `sdk.dir=${escapedSdk}\n`, 'utf8');

const isWin = process.platform === 'win32';
const gradlew = isWin ? 'gradlew.bat' : './gradlew';
const gradleTask = target === 'aab' ? 'bundleRelease' : 'assembleDebug';

console.log(`[Astrojit Mobile] Running Gradle task: ${gradleTask} (SDK: ${sdkDir}, JDK: ${javaHome})`);

execSync(`${gradlew} ${gradleTask}`, {
  cwd: androidDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    JAVA_HOME: javaHome,
    ANDROID_HOME: sdkDir,
    ANDROID_SDK_ROOT: sdkDir,
  },
});

fs.mkdirSync(outDir, { recursive: true });

const buildGradlePath = path.join(androidDir, 'app', 'build.gradle');
const gradleText = fs.existsSync(buildGradlePath) ? fs.readFileSync(buildGradlePath, 'utf8') : '';
const verMatch = gradleText.match(/versionName\s+["']([^"']+)["']/);
const rawVer = verMatch ? verMatch[1] : '1.0';
const shortVer = rawVer.split('.').slice(0, 2).join('.');

if (target === 'aab') {
  const src = path.join(androidDir, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab');
  const dest = path.join(outDir, `Astrojit-v${shortVer}.aab`);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    const sizeMb = (fs.statSync(dest).size / (1024 * 1024)).toFixed(2);
    console.log(`[Astrojit Mobile] Play Store signed AAB ready at: ${dest} (${sizeMb} MB)`);
  }
} else {
  const src = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  const dest = path.join(outDir, `Astrojit-v${shortVer}.apk`);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    const sizeMb = (fs.statSync(dest).size / (1024 * 1024)).toFixed(2);
    console.log(`[Astrojit Mobile] Installable APK ready at: ${dest} (${sizeMb} MB)`);
  }
}
