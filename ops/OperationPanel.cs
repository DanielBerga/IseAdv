using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Collections.Generic;

class OperationPanel : Form {
  Process worker; Label state; TextBox log; ProgressBar progress; bool closing=false,allowClose=false;
  JavaScriptSerializer json=new JavaScriptSerializer();
  OperationPanel(string root) {
    Text="ISEKAI ADVENTURES · Operação local";ClientSize=new Size(650,620);MinimumSize=new Size(590,500);Font=new Font("Segoe UI",10);BackColor=Color.FromArgb(23,40,52);ForeColor=Color.White;
    var layout=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=3};layout.RowStyles.Add(new RowStyle(SizeType.Absolute,65));layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,160));Controls.Add(layout);
    var heading=new Label{Text="ISEKAI ADVENTURES\nUma expedição local ao Jardim do Eco",Dock=DockStyle.Top,Height=65,Padding=new Padding(18,12,10,0),Font=new Font("Segoe UI",13,FontStyle.Bold)};layout.Controls.Add(heading,0,0);
    var content=new FlowLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(16),AutoScroll=true};layout.Controls.Add(content,0,1);
    foreach(var pair in new[]{new[]{"Iniciar jogo","start"},new[]{"Abrir jogo","open"},new[]{"Reiniciar jogo","restart"},new[]{"Parar jogo","stop"},new[]{"Editar região técnica","edit"},new[]{"Ver alterações","preview"},new[]{"Aplicar alterações","apply"}}) {
      var button=new Button{Text=pair[0],Width=185,Height=46,BackColor=Color.FromArgb(166,219,199),ForeColor=Color.FromArgb(20,43,40),FlatStyle=FlatStyle.Flat,Margin=new Padding(5)};string command=pair[1];button.Click+=(s,e)=>Send(command);content.Controls.Add(button);
    }
    state=new Label{Text="Abrindo supervisor local…",Width=590,Height=64,Margin=new Padding(5,16,5,5)};content.Controls.Add(state);
    progress=new ProgressBar{Width=590,Height=9,Style=ProgressBarStyle.Continuous};content.Controls.Add(progress);
    content.Controls.Add(new Label{Text="Fechar este painel encerra apenas o jogo iniciado por ele.\nO Editor e instâncias de outros terminais são preservados.",Width=590,Height=48,Margin=new Padding(5,12,5,5)});
    log=new TextBox{Dock=DockStyle.Bottom,Height=160,Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Vertical,BackColor=Color.FromArgb(13,28,37),ForeColor=Color.FromArgb(207,224,223),Font=new Font("Consolas",9)};log.Dock=DockStyle.Fill;layout.Controls.Add(log,0,2);
    worker=new Process{StartInfo=new ProcessStartInfo("node","\""+Path.Combine(root,"ops","operator.mjs")+"\""){WorkingDirectory=root,UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=System.Text.Encoding.UTF8,StandardErrorEncoding=System.Text.Encoding.UTF8},EnableRaisingEvents=true};
    worker.OutputDataReceived+=(s,e)=>{if(e.Data!=null)UI(()=>Receive(e.Data));};worker.ErrorDataReceived+=(s,e)=>{if(e.Data!=null)UI(()=>Append(e.Data));};worker.Exited+=(s,e)=>UI(()=>{if(!closing)state.Text="Supervisor encerrou. Feche e abra o painel novamente. Veja o log.";});
    Shown+=(sender,args)=>{try{worker.Start();worker.BeginOutputReadLine();worker.BeginErrorReadLine();}catch(Exception e){state.Text="Não foi possível iniciar Node. Instale as dependências com npm ci e reabra.";Append(e.Message);}};
    FormClosing+=async(s,e)=>{if(allowClose)return;e.Cancel=true;if(closing)return;closing=true;state.Text="Encerrando o jogo deste painel com segurança…";Send("quit");bool ended=await Task.Run(()=>{try{return worker.WaitForExit(30000);}catch{return true;}});if(ended){allowClose=true;Close();}else{closing=false;state.Text="Operação ainda em andamento. Aguarde e tente fechar novamente; nenhum processo foi encerrado à força.";}};
  }
  void UI(Action action){try{if(IsHandleCreated&&!IsDisposed)BeginInvoke(action);}catch{}}
  void Send(string action){try{if(!worker.HasExited){worker.StandardInput.WriteLine(json.Serialize(new Dictionary<string,string>{{"action",action}}));worker.StandardInput.Flush();}}catch(Exception e){Append(e.Message);}}
  void Append(string message){log.AppendText(message+Environment.NewLine);if(log.Lines.Length>140)log.Lines=new List<string>(log.Lines).GetRange(log.Lines.Length-100,100).ToArray();log.SelectionStart=log.TextLength;log.ScrollToCaret();}
  void Receive(string line){try{var data=json.Deserialize<Dictionary<string,object>>(line);string type=Convert.ToString(data["type"]),message=Convert.ToString(data["message"]);if(type=="open"){Process.Start(new ProcessStartInfo(message){UseShellExecute=true});return;}if(type=="log")Append(message);else{state.Text=message;state.ForeColor=type=="error"?Color.LightSalmon:Color.White;}if(data.ContainsKey("busy"))progress.Style=Convert.ToBoolean(data["busy"])?ProgressBarStyle.Marquee:ProgressBarStyle.Continuous;}catch{Append(line);}}
  [STAThread] static void Main(string[] args){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);string root=args.Length>0?Path.GetFullPath(args[0]):Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"..",".."));Application.Run(new OperationPanel(root));}
}
