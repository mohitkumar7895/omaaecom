$ErrorActionPreference = "Stop"

$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.12.101-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:GRADLE_USER_HOME = "B:\Delhi Pro\omaaecom\scratch\gradle-home"
$env:TEMP = "B:\Delhi Pro\omaaecom\scratch\tmp"
$env:TMP = "B:\Delhi Pro\omaaecom\scratch\tmp"
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME, $env:TEMP | Out-Null

Set-Location "B:\Delhi Pro\omaaecom\admin-app\android"
.\gradlew.bat assembleRelease --no-daemon

$apkSource = "B:\Delhi Pro\omaaecom\admin-app\android\app\build\outputs\apk\release\app-release.apk"
$apkDest = "B:\Delhi Pro\omaaecom\admin-app\OC-Partner-Admin.apk"

if (Test-Path $apkSource) {
  Copy-Item $apkSource $apkDest -Force
  Write-Host "SUCCESS: APK ready at $apkDest"
} else {
  Write-Error "APK build output not found at $apkSource"
  exit 1
}
