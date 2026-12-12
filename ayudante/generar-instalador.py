# Versión del ayudante: el número va en el nombre del protocolo; si cambia, la app detecta que falta actualizar
VER = '2'
# Genera instalar-ayudante-solicitudes.cmd a partir de solicitudestp-copiar.ps1 (el script va incrustado en base64, en trozos cortos para cmd)
import base64, os
d = os.path.dirname(os.path.abspath(__file__))
salida = os.path.join(d, '..', 'web', 'ayudante')  # el instalador se publica con la app
ps = open(os.path.join(d, 'solicitudestp-copiar.ps1'), encoding='utf-8').read()
b = base64.b64encode(ps.encode('utf-8-sig')).decode()
trozos = [b[i:i + 3000] for i in range(0, len(b), 3000)]
L = ['@echo off',
     'rem Solicitudes TP - instala el ayudante para pegar archivos en WhatsApp (solo para tu usuario de Windows, no necesita administrador)',
     'set "D=%LOCALAPPDATA%\SolicitudesTP"',
     'if not exist "%D%" mkdir "%D%"',
     'set "B=%D%\solicitudestp-copiar.b64"',
     'type nul > "%B%"']
L += ['>>"%B%" echo ' + t for t in trozos]
L += ['powershell -NoProfile -ExecutionPolicy Bypass -Command "$b = (Get-Content -Raw $env:LOCALAPPDATA\SolicitudesTP\solicitudestp-copiar.b64) -replace \'\s\',\'\'; [IO.File]::WriteAllBytes($env:LOCALAPPDATA + \'\SolicitudesTP\solicitudestp-copiar.ps1\', [Convert]::FromBase64String($b))"',
      'del "%B%"',
      'reg delete "HKCU\Software\Classes\solicitudestp-copiar" /f >nul 2>&1',
      'reg add "HKCU\Software\Classes\solicitudestp-copiar' + VER + '" /ve /d "URL:Solicitudes TP copiar archivos" /f >nul',
      'reg add "HKCU\Software\Classes\solicitudestp-copiar' + VER + '" /v "URL Protocol" /d "" /f >nul',
      # Lanzador invisible (wscript): con Windows Terminal, -WindowStyle Hidden no ocultaba la consola
      '>"%D%\\solicitudestp-copiar.vbs" echo CreateObject("WScript.Shell").Run "powershell.exe -NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File ""%D%\\solicitudestp-copiar.ps1"" """ ^& WScript.Arguments(0) ^& """", 0, False',
      'reg add "HKCU\\Software\\Classes\\solicitudestp-copiar' + VER + '\\shell\\open\\command" /ve /d "wscript.exe \\"%D%\\solicitudestp-copiar.vbs\\" \\"%%1\\"" /f >nul',
      'echo.',
      'echo  Listo: el ayudante de Solicitudes TP quedo instalado.',
      'echo  En la app: Exportar y compartir ^> WhatsApp ^> "Copiar y pegar en WhatsApp".',
      'echo  Haz clic en el chat de WhatsApp y el archivo se pega solo.',
      'echo.',
      'pause']
open(os.path.join(salida, 'instalar-ayudante-solicitudes.cmd'), 'wb').write(('\r\n'.join(L) + '\r\n').encode('ascii'))
print(len(trozos), 'trozos')
