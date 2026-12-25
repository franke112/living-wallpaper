#!/usr/bin/env python3
"""The package for the Microsoft Store, of the folder that build.py has made -> windows/build/Living wallpaper.msix. Microsoft signs it when it is sent in: no warning for anybody, and it can be shown to chosen people only
("private audience", https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/visibility-options). Not signed here, so it cannot be opened directly.

  windows/.venv/Scripts/python windows/package/store.py --sdk FOLDER        FOLDER: makeappx.exe and makepri.exe, x64, of Microsoft.Windows.SDK.BuildTools (nuget.org)

Name and publisher are given by Partner Center (Product identity) once the name is reserved: they go into store.json beside this file. Until then the package is only good for trying.
"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; BUILD = HERE.parent / "build"; SRC, STAGE = BUILD / "Living wallpaper", BUILD / "store"
ap = argparse.ArgumentParser(); ap.add_argument("--sdk", required=True, type=Path); a = ap.parse_args()
ident = {"name": "LivingWallpaper.Test", "publisher": "CN=Test", "publisherName": "Test", "displayName": "Living Wallpaper"}          # displayName: as reserved in Partner Center 2026-12-25, letter by letter
if (HERE / "store.json").exists(): ident.update(json.loads((HERE / "store.json").read_text(encoding="utf-8")))
v = [int(x) for x in (HERE / "version.txt").read_text().split(".")]; VERSION = f"{max(1, v[0])}.{v[1]}.{v[2]}.0"            # the Store does not take a version that begins with 0, and wants the last one for itself

MANIFEST = f'''<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10" xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10" xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
  xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10" xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities" IgnorableNamespaces="uap uap10 desktop rescap">
  <Identity Name="{ident["name"]}" Publisher="{ident["publisher"]}" Version="{VERSION}" ProcessorArchitecture="x64" />
  <Properties><DisplayName>{ident["displayName"]}</DisplayName><PublisherDisplayName>{ident["publisherName"]}</PublisherDisplayName><Logo>Assets\\StoreLogo.png</Logo></Properties>
  <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26200.0" /></Dependencies>
  <Resources><Resource Language="en-us" /><Resource Language="sv-se" /></Resources>
  <Applications>
    <Application Id="App" Executable="pythonw.exe" uap10:Parameters="-m bakgrund" uap10:RuntimeBehavior="packagedClassicApp" uap10:TrustLevel="mediumIL">
      <uap:VisualElements DisplayName="{ident["displayName"]}" Description="The harbour of Malmö with the real weather, space, or your own pictures, as a living wallpaper" BackgroundColor="transparent" Square150x150Logo="Assets\\Square150x150Logo.png" Square44x44Logo="Assets\\Square44x44Logo.png" />
      <Extensions>
        <desktop:Extension Category="windows.startupTask" Executable="pythonw.exe" uap10:Parameters="-m bakgrund" uap10:RuntimeBehavior="packagedClassicApp" uap10:TrustLevel="mediumIL"><desktop:StartupTask TaskId="start" Enabled="true" DisplayName="{ident["displayName"]}" /></desktop:Extension>
      </Extensions>
    </Application>
  </Applications>
  <Capabilities><rescap:Capability Name="runFullTrust" /></Capabilities>
</Package>
'''


def run(tool, *args):
    r = subprocess.run([str(a.sdk / tool), *map(str, args)], capture_output=True, text=True, errors="replace")
    if r.returncode: sys.exit(f"{tool} {args[0]}: {r.returncode}\n" + "\n".join((r.stdout + r.stderr).strip().split("\n")[-12:]))


def pictures():
    sys.path.insert(0, str(HERE.parent / "icon")); import draw
    to, up = STAGE / "Assets", BUILD / "store-listing"; to.mkdir(); up.mkdir(exist_ok=True)
    for scale in (100, 125, 150, 200, 400):
        for name, s, share in (("StoreLogo", 50, 1), ("Square44x44Logo", 44, 1), ("Square150x150Logo", 150, .66)): draw.one(round(s*scale/100), share).save(str(to / f"{name}.scale-{scale}.png"))
    for s in (16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256):             # without a plate behind it, on a dark taskbar and on a light one
        for form in ("", "_altform-unplated", "_altform-lightunplated"): draw.one(s).save(str(to / f"Square44x44Logo.targetsize-{s}{form}.png"))
    for s in (300, 1080, 2160): draw.one(s, corner=0).save(str(up / f"icon-{s}.png"))                                       # sent in by hand with the listing: app tile icon and box art


if not (SRC / "pythonw.exe").exists(): sys.exit("first: windows/package/build.py")
shutil.rmtree(STAGE, ignore_errors=True); STAGE.mkdir(); pictures(); (STAGE / "AppxManifest.xml").write_text(MANIFEST, encoding="utf-8")
cfg, files, out = BUILD / "store-pri.xml", BUILD / "store-files.txt", BUILD / "Living wallpaper.msix"
run("makepri.exe", "createconfig", "/cf", cfg, "/dq", "en-US", "/o"); run("makepri.exe", "new", "/pr", STAGE, "/cf", cfg, "/of", STAGE / "resources.pri", "/o")
files.write_text("[Files]\n" + "".join(f'"{f}" "{f.relative_to(root)}"\n' for root in (STAGE, SRC) for f in sorted(root.rglob("*")) if f.is_file()), encoding="utf-8")
run("makeappx.exe", "pack", "/f", files, "/p", out, "/o")          # reads the manifest against Microsoft's rules
print(f"{out}: {out.stat().st_size/1e6:.0f} MB, version {VERSION}, {ident['name']}" + ("" if (HERE / "store.json").exists() else "  (no store.json yet: only for trying)"))
