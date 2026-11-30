param([string]$Docx, [string]$Pdf)
$ErrorActionPreference = 'Stop'
$Docx = [IO.Path]::GetFullPath($Docx)
$Pdf = [IO.Path]::GetFullPath($Pdf)
# Abre el informe en Word, actualiza el índice y los campos, guarda el .docx y exporta el PDF.
# Solo cierra la instancia de Word que este script creó; nunca toca un Word que ya estuviera abierto.
$previos = @(Get-Process WINWORD -ErrorAction SilentlyContinue | ForEach-Object { $_.Id })
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class WordOwner {
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
}
'@
$word = New-Object -ComObject Word.Application
Start-Sleep -Milliseconds 500
$nuevos = @(Get-Process WINWORD -ErrorAction SilentlyContinue | Where-Object { $previos -notcontains $_.Id })
if ($nuevos.Count -ne 1) {
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
    throw 'No se pudo demostrar una instancia propia; no se modifica ni se cierra.'
}
[uint32]$ownerId = $nuevos[0].Id
$propios = @([int]$ownerId)
$word.Visible = $false
$word.DisplayAlerts = 0
$word.Options.SaveNormalPrompt = $false
$word.AutomationSecurity = 3
try {
    Write-Output "word_pid=$ownerId; abriendo=$Docx"
    $doc = $word.Documents.Open($Docx, $false, $false)
    try {
        [uint32]$documentOwner = 0
        [void][WordOwner]::GetWindowThreadProcessId([IntPtr]$doc.Windows.Item(1).Hwnd, [ref]$documentOwner)
        if ($documentOwner -ne $ownerId) { throw 'PID del documento distinto de la instancia creada.' }
        Write-Output 'Documento abierto; actualizando campos.'
        if ($doc.ReadOnly) { throw 'DOCX bloqueado o abierto como solo lectura.' }
        foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
        # estilos integrados del índice (Word los crea localizados, p. ej. «TDC 2»): interlineado sencillo y compacto
        foreach ($par in @(@(-20, 2, 0, 9.5), @(-21, 0, 0, 9), @(-36, 0, 1, 9))) {
            try {
                $st = $doc.Styles.Item($par[0])
                $st.Font.Size = $par[3]
                $st.ParagraphFormat.KeepWithNext = 0
                $st.ParagraphFormat.KeepTogether = -1
                $st.ParagraphFormat.LineSpacingRule = 0
                $st.ParagraphFormat.SpaceBefore = $par[1]
                $st.ParagraphFormat.SpaceAfter = $par[2]
            } catch { }
        }
        $doc.Fields.Update() | Out-Null
        foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
        $doc.Repaginate()
        foreach ($toc in $doc.TablesOfContents) { $toc.UpdatePageNumbers() }
        $doc.Save()
        $staging = $Pdf + '.exportando.pdf'
        $doc.ExportAsFixedFormat($staging, 17)
        $bytes = [IO.File]::ReadAllBytes($staging)
        if ($bytes.Length -lt 1000 -or [Text.Encoding]::ASCII.GetString($bytes, 0, 5) -ne '%PDF-') { throw 'PDF invalido.' }
        Move-Item -LiteralPath $staging -Destination $Pdf -Force
        Write-Output ("paginas=" + $doc.ComputeStatistics(2) + "; word_pid=" + $ownerId)
    } finally { $doc.Saved = $true; $doc.Close(0); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($doc) }
} finally {
    try { $word.NormalTemplate.Saved = $true } catch { }
    $word.Quit([ref]([object]0))
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
    if ($propios.Count -gt 0) {
        $limite = (Get-Date).AddSeconds(15)
        do {
            Start-Sleep -Milliseconds 500
            $vivos = @(Get-Process -Id $propios -ErrorAction SilentlyContinue)
        } while ($vivos.Count -gt 0 -and (Get-Date) -lt $limite)
        if ($vivos.Count -gt 0) { Write-Warning "Word propio PID $ownerId sigue activo; no se cierra ningun proceso ajeno." }
    }
}
