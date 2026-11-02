import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
const root=process.cwd(),source=path.join(root,'ops/OperationPanel.cs'),output=path.join(root,'artifacts/operator/ISEKAI-Painel.exe');
mkdirSync(path.dirname(output),{recursive:true});
if(!existsSync(output)||statSync(source).mtimeMs>statSync(output).mtimeMs)execFileSync(path.join(process.env.WINDIR??'C:\\Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/target:winexe','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll','/out:'+output,source],{stdio:'inherit',windowsHide:true});
console.log('Painel local pronto.');
