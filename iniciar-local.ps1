param(
    [ValidateRange(1, 65535)]
    [int]$Port = 4173
)

$ErrorActionPreference = 'Stop'
$taskEnvironmentNames = @('PORT', 'PYTHON_BIN', 'PYTHONPATH', 'FFMPEG_PATH')
$taskPreviousEnvironment = @{}
foreach ($taskName in $taskEnvironmentNames) {
    $taskPreviousEnvironment[$taskName] = [Environment]::GetEnvironmentVariable($taskName, 'Process')
}

Push-Location -LiteralPath $PSScriptRoot
try {
    $env:PORT = [string]$Port
    $taskPython = Join-Path $PSScriptRoot '.venv/Scripts/python.exe'
    if (Test-Path -LiteralPath $taskPython) {
        $env:PYTHON_BIN = $taskPython
    } else {
        $taskPythonCommand = Get-Command python -ErrorAction SilentlyContinue
        if ($taskPythonCommand) { $env:PYTHON_BIN = $taskPythonCommand.Source }
    }

    $taskPythonPackages = Join-Path $PSScriptRoot '.render-python'
    if (Test-Path -LiteralPath $taskPythonPackages) {
        $env:PYTHONPATH = $taskPythonPackages
        if ($taskPreviousEnvironment['PYTHONPATH']) {
            $env:PYTHONPATH += [IO.Path]::PathSeparator + $taskPreviousEnvironment['PYTHONPATH']
        }
    }

    $taskFfmpegCommand = Get-Command ffmpeg -ErrorAction SilentlyContinue
    if ($taskFfmpegCommand) {
        $env:FFMPEG_PATH = $taskFfmpegCommand.Source
    } elseif ($env:PYTHON_BIN -and -not $env:FFMPEG_PATH) {
        # Use the optional local test binary when it is installed; never download it here.
        $taskFfmpegPath = & $env:PYTHON_BIN -c "import importlib.util; s=importlib.util.find_spec('imageio_ffmpeg'); print(__import__('imageio_ffmpeg').get_ffmpeg_exe() if s else '')"
        if ($LASTEXITCODE -eq 0 -and $taskFfmpegPath -and (Test-Path -LiteralPath $taskFfmpegPath)) {
            $env:FFMPEG_PATH = $taskFfmpegPath
        }
    }

    & node (Join-Path $PSScriptRoot 'server.mjs')
} finally {
    Pop-Location
    foreach ($taskName in $taskEnvironmentNames) {
        [Environment]::SetEnvironmentVariable($taskName, $taskPreviousEnvironment[$taskName], 'Process')
    }
}
