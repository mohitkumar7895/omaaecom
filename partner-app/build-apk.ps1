$ErrorActionPreference = "Stop"
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.12.101-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"

$gradleHome = "B:\Delhi Pro\omaaecom\scratch\gradle-home"
$tempDir = "B:\Delhi Pro\omaaecom\scratch\tmp"
New-Item -ItemType Directory -Force -Path $gradleHome, $tempDir | Out-Null

# Reuse already-downloaded Gradle 8.13 wrapper dist from C: if not yet in B:
$srcDist = "$env:USERPROFILE\.gradle\wrapper\dists\gradle-8.13-bin"
$dstDist = "$gradleHome\wrapper\dists\gradle-8.13-bin"
if ((Test-Path $srcDist) -and -not (Test-Path $dstDist)) {
  New-Item -ItemType Directory -Force -Path "$gradleHome\wrapper\dists" | Out-Null
  Copy-Item -Recurse -Force $srcDist $dstDist
}

$env:GRADLE_USER_HOME = $gradleHome
$env:TEMP = $tempDir
$env:TMP = $tempDir
$env:GRADLE_OPTS = "-Djava.net.preferIPv4Stack=true"

Set-Location "$PSScriptRoot\android"
.\gradlew.bat assembleRelease --no-daemon
if ($LASTEXITCODE -ne 0) {
  throw "Gradle assembleRelease failed with exit code $LASTEXITCODE"
}

$apk = "$PSScriptRoot\android\app\build\outputs\apk\release\app-release.apk"
if (Test-Path $apk) {
  $dest = "$PSScriptRoot\OMAA-Partner-2.0.apk"
  Copy-Item -Force $apk $dest
  Write-Output "SUCCESS: APK ready at $dest"
} else {
  throw "APK not found at $apk"
}
