const { app, BrowserWindow, ipcMain, shell } = require('electron')
const { execFile } = require('node:child_process')
const path = require('node:path')

const isDev = process.env.VITE_DEV_SERVER_URL

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 920,
    minHeight: 680,
    backgroundColor: '#eef2f6',
    title: 'Valorant Utility Hub',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'electron-preload.cjs'),
      sandbox: false,
    },
  })

  mainWindow.removeMenu()

  if (isDev) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'))
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

function applyResolution(width, height) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({
        ok: false,
        message: 'Tinh nang doi resolution hien chi ho tro Windows.',
      })
      return
    }

    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 640 ||
      height < 480 ||
      width > 7680 ||
      height > 4320
    ) {
      resolve({ ok: false, message: 'Do phan giai khong hop le.' })
      return
    }

    const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;

public class DisplaySettings {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
  public struct DEVMODE {
    private const int CCHDEVICENAME = 32;
    private const int CCHFORMNAME = 32;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = CCHDEVICENAME)]
    public string dmDeviceName;
    public short dmSpecVersion;
    public short dmDriverVersion;
    public short dmSize;
    public short dmDriverExtra;
    public int dmFields;
    public int dmPositionX;
    public int dmPositionY;
    public int dmDisplayOrientation;
    public int dmDisplayFixedOutput;
    public short dmColor;
    public short dmDuplex;
    public short dmYResolution;
    public short dmTTOption;
    public short dmCollate;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = CCHFORMNAME)]
    public string dmFormName;
    public short dmLogPixels;
    public int dmBitsPerPel;
    public int dmPelsWidth;
    public int dmPelsHeight;
    public int dmDisplayFlags;
    public int dmDisplayFrequency;
    public int dmICMMethod;
    public int dmICMIntent;
    public int dmMediaType;
    public int dmDitherType;
    public int dmReserved1;
    public int dmReserved2;
    public int dmPanningWidth;
    public int dmPanningHeight;
  }

  [DllImport("user32.dll")]
  public static extern int EnumDisplaySettings(string deviceName, int modeNum, ref DEVMODE devMode);

  [DllImport("user32.dll")]
  public static extern int ChangeDisplaySettings(ref DEVMODE devMode, int flags);
}
"@

$devMode = New-Object DisplaySettings+DEVMODE
$devMode.dmSize = [System.Runtime.InteropServices.Marshal]::SizeOf($devMode)
$null = [DisplaySettings]::EnumDisplaySettings($null, -1, [ref]$devMode)
$bestMode = $null
for ($i = 0; $i -lt 1000; $i++) {
  $mode = New-Object DisplaySettings+DEVMODE
  $mode.dmSize = [System.Runtime.InteropServices.Marshal]::SizeOf($mode)
  if ([DisplaySettings]::EnumDisplaySettings($null, $i, [ref]$mode) -eq 0) { break }
  if ($mode.dmPelsWidth -eq ${width} -and $mode.dmPelsHeight -eq ${height}) {
    if ($null -eq $bestMode -or $mode.dmDisplayFrequency -gt $bestMode.dmDisplayFrequency) {
      $bestMode = $mode
    }
  }
}

if ($null -eq $bestMode) {
  [PSCustomObject]@{
    ok = $false
    code = -100
    message = "Driver chua expose ${width} x ${height}. Hay tao custom resolution trong NVIDIA/AMD control panel truoc."
  } | ConvertTo-Json -Compress
  exit
}

$bestMode.dmFields = 0x40000 -bor 0x80000 -bor 0x100000 -bor 0x400000
$testResult = [DisplaySettings]::ChangeDisplaySettings([ref]$bestMode, 0x02)
if ($testResult -ne 0) {
  [PSCustomObject]@{
    ok = $false
    code = $testResult
    message = "Windows test mode that bai voi ma loi $testResult."
  } | ConvertTo-Json -Compress
  exit
}

$result = [DisplaySettings]::ChangeDisplaySettings([ref]$bestMode, 0x01)

$message = switch ($result) {
  0 { "Da doi desktop resolution sang ${width} x ${height} @$($bestMode.dmDisplayFrequency)Hz." }
  1 { "Da doi resolution, Windows co the can restart de ap dung day du." }
  -2 { "Windows/GPU khong chap nhan do phan giai nay. Hay tao custom resolution trong driver truoc." }
  -1 { "Driver khong doi duoc resolution nay." }
  default { "Doi resolution that bai voi ma loi $result." }
}

[PSCustomObject]@{
  ok = ($result -eq 0 -or $result -eq 1)
  code = $result
  message = $message
} | ConvertTo-Json -Compress
`

    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { windowsHide: true, timeout: 15000 },
      (error, stdout, stderr) => {
        if (error) {
          resolve({
            ok: false,
            message: stderr.trim() || error.message || 'Khong the doi resolution.',
          })
          return
        }

        try {
          resolve(JSON.parse(stdout.trim()))
        } catch {
          resolve({
            ok: false,
            message: stdout.trim() || 'Khong doc duoc ket qua doi resolution.',
          })
        }
      },
    )
  })
}

ipcMain.handle('display:apply-resolution', (_event, payload) =>
  applyResolution(Number(payload?.width), Number(payload?.height)),
)

function getDisplayModes() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ ok: false, modes: [], message: 'Chi ho tro Windows.' })
      return
    }

    const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;

public class DisplaySettings {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
  public struct DEVMODE {
    private const int CCHDEVICENAME = 32;
    private const int CCHFORMNAME = 32;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = CCHDEVICENAME)]
    public string dmDeviceName;
    public short dmSpecVersion;
    public short dmDriverVersion;
    public short dmSize;
    public short dmDriverExtra;
    public int dmFields;
    public int dmPositionX;
    public int dmPositionY;
    public int dmDisplayOrientation;
    public int dmDisplayFixedOutput;
    public short dmColor;
    public short dmDuplex;
    public short dmYResolution;
    public short dmTTOption;
    public short dmCollate;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = CCHFORMNAME)]
    public string dmFormName;
    public short dmLogPixels;
    public int dmBitsPerPel;
    public int dmPelsWidth;
    public int dmPelsHeight;
    public int dmDisplayFlags;
    public int dmDisplayFrequency;
    public int dmICMMethod;
    public int dmICMIntent;
    public int dmMediaType;
    public int dmDitherType;
    public int dmReserved1;
    public int dmReserved2;
    public int dmPanningWidth;
    public int dmPanningHeight;
  }

  [DllImport("user32.dll")]
  public static extern int EnumDisplaySettings(string deviceName, int modeNum, ref DEVMODE devMode);
}
"@

$items = @{}
for ($i = 0; $i -lt 1000; $i++) {
  $mode = New-Object DisplaySettings+DEVMODE
  $mode.dmSize = [System.Runtime.InteropServices.Marshal]::SizeOf($mode)
  if ([DisplaySettings]::EnumDisplaySettings($null, $i, [ref]$mode) -eq 0) { break }
  $key = "$($mode.dmPelsWidth)x$($mode.dmPelsHeight)"
  if (-not $items.ContainsKey($key) -or $mode.dmDisplayFrequency -gt $items[$key].refreshRate) {
    $items[$key] = [PSCustomObject]@{
      width = $mode.dmPelsWidth
      height = $mode.dmPelsHeight
      refreshRate = $mode.dmDisplayFrequency
      label = "$($mode.dmPelsWidth) x $($mode.dmPelsHeight) @$($mode.dmDisplayFrequency)Hz"
    }
  }
}

[PSCustomObject]@{
  ok = $true
  modes = @($items.Values | Sort-Object width,height)
  message = "Da doc display modes."
} | ConvertTo-Json -Compress -Depth 4
`

    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { windowsHide: true, timeout: 15000 },
      (error, stdout, stderr) => {
        if (error) {
          resolve({
            ok: false,
            modes: [],
            message: stderr.trim() || error.message || 'Khong doc duoc display modes.',
          })
          return
        }

        try {
          resolve(JSON.parse(stdout.trim()))
        } catch {
          resolve({
            ok: false,
            modes: [],
            message: stdout.trim() || 'Khong doc duoc display modes.',
          })
        }
      },
    )
  })
}

ipcMain.handle('display:get-modes', () => getDisplayModes())

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
