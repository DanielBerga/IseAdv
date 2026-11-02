import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
const file=path.resolve(process.argv[2]??''),directory=path.resolve('artifacts/checkpoints');
if(!file.toLowerCase().startsWith(directory.toLowerCase()+path.sep)||!file.endsWith('.zip'))throw Error('Informe um ZIP em artifacts/checkpoints');
const metadata=JSON.parse(readFileSync(file+'.json','utf8')),hash=createHash('sha256').update(readFileSync(file)).digest('hex');
if(hash!==metadata.sha256)throw Error('Hash do ZIP diverge do recibo');
const command=String.raw`
Add-Type -AssemblyName System.IO.Compression.FileSystem
$checkpointZip=[IO.Compression.ZipFile]::OpenRead($env:ISEKAI_VERIFY_ZIP)
try {
  $checkpointExpected=@{}
  $checkpointEntry=$checkpointZip.GetEntry('SHA256SUMS.txt')
  if(!$checkpointEntry){throw 'Manifesto ausente'}
  $checkpointReader=New-Object IO.StreamReader($checkpointEntry.Open())
  try { while(($checkpointLine=$checkpointReader.ReadLine()) -ne $null){if($checkpointLine){$checkpointParts=$checkpointLine -split '  ',2;$checkpointExpected[$checkpointParts[1]]=$checkpointParts[0]}} } finally {$checkpointReader.Dispose()}
  $checkpointCount=0
  foreach($checkpointFile in $checkpointZip.Entries){
    $checkpointName=$checkpointFile.FullName.Replace([char]92,[char]47)
    if($checkpointName.EndsWith('/') -or $checkpointName -eq 'SHA256SUMS.txt'){continue}
    if(!$checkpointExpected.ContainsKey($checkpointName)){throw "Arquivo fora do manifesto: $checkpointName"}
    $checkpointStream=$checkpointFile.Open();$checkpointSHA=[Security.Cryptography.SHA256]::Create()
    try{$checkpointActual=[BitConverter]::ToString($checkpointSHA.ComputeHash($checkpointStream)).Replace('-','').ToLowerInvariant()}finally{$checkpointStream.Dispose();$checkpointSHA.Dispose()}
    if($checkpointActual -ne $checkpointExpected[$checkpointName]){throw "Hash divergente: $checkpointName"}
    $checkpointCount++
  }
  if($checkpointCount -ne $checkpointExpected.Count){throw 'Contagem divergente'}
  @{files=$checkpointCount;allHashesMatch=$true;technicalSourceHash=$checkpointExpected['content/regions/technical.json']} | ConvertTo-Json -Compress
} finally {$checkpointZip.Dispose()}
`;
const details=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,env:{...process.env,ISEKAI_VERIFY_ZIP:file}}));
const result={...details,zip:file,sha256:hash,verifiedAt:new Date().toISOString()};
writeFileSync(file+'.verified.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
