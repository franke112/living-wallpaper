; setup.exe of the folder that build.py has made: ISCC.exe windows\package\setup.iss -> windows\build\Living wallpaper setup.exe. Inno Setup 7, https://jrsoftware.org
; One page and one button: for this user only, no administrator, nothing else on the computer is touched. Removed in Settings > Apps like any program, with choices and weather.
#define Version Trim(FileRead(FileOpen(AddBackslash(SourcePath) + "version.txt")))
#define Name "Living wallpaper"

[Setup]
AppId={{6C1B9E57-0E0B-4B0B-9C55-7D1F0A2B7E11}
AppName={#Name}
AppVersion={#Version}
AppPublisher={#Name}
VersionInfoVersion={#Version}
DefaultDirName={autopf}\{#Name}
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
DisableWelcomePage=yes
DisableDirPage=yes
DisableProgramGroupPage=yes
DisableReadyPage=yes
ShowLanguageDialog=no
WizardStyle=modern dynamic
SetupIconFile=..\build\Living wallpaper\living-wallpaper.ico
UninstallDisplayIcon={app}\living-wallpaper.ico
UninstallDisplayName={#Name}
OutputDir=..\build
OutputBaseFilename={#Name} setup
Compression=lzma2/max
SolidCompression=yes
LZMANumBlockThreads=4

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "sv"; MessagesFile: "compiler:Languages\Swedish.isl"

[CustomMessages]
en.auto=Start with Windows
sv.auto=Starta med Windows
en.go=Show the wallpaper now
sv.go=Visa bakgrunden nu
en.busy=Living wallpaper is running and does not quit. Right-click its icon by the clock, choose Quit, and try again.
sv.busy=Living wallpaper är igång och avslutas inte. Högerklicka på ikonen vid klockan, välj Avsluta och försök igen.

[Tasks]
Name: "auto"; Description: "{cm:auto}"

[InstallDelete]
Type: filesandordirs; Name: "{app}\app"
Type: filesandordirs; Name: "{app}\lib"

[Files]
Source: "..\build\Living wallpaper\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{autoprograms}\{#Name}"; Filename: "{app}\pythonw.exe"; Parameters: """{app}\app\windows\bakgrund.py"""; WorkingDir: "{app}"; IconFilename: "{app}\living-wallpaper.ico"; AppUserModelID: "LivingWallpaper"

[Registry]
; the same line as skrivbord.py writes when the choice is made in the icon's menu
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "{#Name}"; ValueData: """{app}\pythonw.exe"" ""{app}\app\windows\bakgrund.py"""; Tasks: auto; Check: NotSwitchedOff
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: none; ValueName: "{#Name}"; Flags: uninsdeletevalue dontcreatekey
; what Windows notes when somebody switches it off among the startup apps
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run"; ValueType: none; ValueName: "{#Name}"; Flags: uninsdeletevalue dontcreatekey

[Run]
Filename: "{app}\pythonw.exe"; Parameters: """{app}\app\windows\bakgrund.py"""; WorkingDir: "{app}"; Description: "{cm:go}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\pythonw.exe"; Parameters: """{app}\app\windows\bakgrund.py"" --quit"; RunOnceId: "quit"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\app"
Type: filesandordirs; Name: "{app}\lib"
Type: filesandordirs; Name: "{localappdata}\living-wallpaper"
Type: filesandordirs; Name: "{localappdata}\{#Name}\cache"
Type: dirifempty; Name: "{localappdata}\{#Name}"

[Code]
var
  WasThere, WasAuto: Boolean;

function InitializeSetup: Boolean;
begin
  WasThere := RegKeyExists(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\{6C1B9E57-0E0B-4B0B-9C55-7D1F0A2B7E11}_is1');
  WasAuto := RegValueExists(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', '{#Name}');
  Result := True;
end;

{ a new version does not switch on again what somebody has switched off in the icon's menu }
function NotSwitchedOff: Boolean;
begin
  Result := WasAuto or not WasThere;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Code: Integer;
begin
  Result := '';
  if FileExists(ExpandConstant('{app}\pythonw.exe')) then
    if Exec(ExpandConstant('{app}\pythonw.exe'), ExpandConstant('"{app}\app\windows\bakgrund.py" --quit'), '', SW_HIDE, ewWaitUntilTerminated, Code) and (Code <> 0) then
      Result := CustomMessage('busy');
end;

{ Windows 11 remembers every icon that has been by the clock, and lists it in Settings: ours goes too }
procedure CurUninstallStepChanged(Step: TUninstallStep);
var
  Keys: TArrayOfString; I: Integer; Exe: String;
begin
  if (Step = usPostUninstall) and RegGetSubkeyNames(HKCU, 'Control Panel\NotifyIconSettings', Keys) then
    for I := 0 to GetArrayLength(Keys) - 1 do
      if RegQueryStringValue(HKCU, 'Control Panel\NotifyIconSettings\' + Keys[I], 'ExecutablePath', Exe) and (Pos('\{#Name}\pythonw.exe', Exe) > 0) then
        RegDeleteKeyIncludingSubkeys(HKCU, 'Control Panel\NotifyIconSettings\' + Keys[I]);
end;
