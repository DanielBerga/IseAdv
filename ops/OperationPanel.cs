using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Collections.Generic;

class OperationPanel : Form {
  Process worker;
  Label regionBanner;
  Label state;
  TextBox log;
  ProgressBar progress;
  Button btnAdventure;
  Button btnTechnical;
  bool closing = false, allowClose = false;
  string currentRegion = "adventure";
  JavaScriptSerializer json = new JavaScriptSerializer();

  OperationPanel(string root) {
    Text = "ISEKAI ADVENTURES · Operação e Autoria Local";
    ClientSize = new Size(680, 690);
    MinimumSize = new Size(620, 560);
    Font = new Font("Segoe UI", 10);
    BackColor = Color.FromArgb(23, 40, 52);
    ForeColor = Color.White;

    var layout = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 3 };
    layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 82));
    layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
    layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 175));
    Controls.Add(layout);

    var headerPanel = new Panel { Dock = DockStyle.Fill, Padding = new Padding(18, 10, 12, 4) };
    var heading = new Label {
      Text = "ISEKAI ADVENTURES · Autoria Visual e Jogo Local",
      Dock = DockStyle.Top,
      Height = 30,
      Font = new Font("Segoe UI", 13, FontStyle.Bold)
    };
    regionBanner = new Label {
      Text = "Região selecionada: Jardim do Eco (adventure.scene)",
      Dock = DockStyle.Top,
      Height = 28,
      ForeColor = Color.FromArgb(166, 219, 199),
      Font = new Font("Segoe UI", 10, FontStyle.Bold)
    };
    headerPanel.Controls.Add(regionBanner);
    headerPanel.Controls.Add(heading);
    layout.Controls.Add(headerPanel, 0, 0);

    var content = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(16, 8, 16, 8), AutoScroll = true };
    layout.Controls.Add(content, 0, 1);

    var actions = new[] {
      new[] { "Região: Jardim do Eco", "select-adventure" },
      new[] { "Região: Área técnica", "select-technical" },
      new[] { "Abrir no Editor", "edit" },
      new[] { "Conferir alterações", "preview" },
      new[] { "Aplicar alterações", "apply" },
      new[] { "Reverter última aplicação", "undo" },
      new[] { "Iniciar jogo", "start" },
      new[] { "Abrir jogo", "open" },
      new[] { "Reiniciar jogo", "restart" },
      new[] { "Parar jogo", "stop" }
    };

    foreach (var pair in actions) {
      var button = new Button {
        Text = pair[0],
        Width = 198,
        Height = 44,
        BackColor = Color.FromArgb(166, 219, 199),
        ForeColor = Color.FromArgb(20, 43, 40),
        FlatStyle = FlatStyle.Flat,
        Margin = new Padding(5)
      };
      string command = pair[1];
      if (command == "select-adventure") btnAdventure = button;
      if (command == "select-technical") btnTechnical = button;
      button.Click += (s, e) => Send(command);
      content.Controls.Add(button);
    }
    UpdateRegionButtons();

    state = new Label { Text = "Abrindo supervisor local…", Width = 620, Height = 58, Margin = new Padding(5, 12, 5, 4) };
    content.Controls.Add(state);

    progress = new ProgressBar { Width = 620, Height = 9, Style = ProgressBarStyle.Continuous };
    content.Controls.Add(progress);

    content.Controls.Add(new Label {
      Text = "Reiniciar jogo recarrega o JSON aplicado e reinicia sessões e progresso temporário em memória.\nFechar este painel encerra apenas o jogo iniciado por ele; o Editor e outros terminais são preservados.",
      Width = 620,
      Height = 48,
      ForeColor = Color.FromArgb(190, 212, 215),
      Margin = new Padding(5, 8, 5, 4)
    });

    log = new TextBox {
      Dock = DockStyle.Fill,
      Multiline = true,
      ReadOnly = true,
      ScrollBars = ScrollBars.Vertical,
      BackColor = Color.FromArgb(13, 28, 37),
      ForeColor = Color.FromArgb(207, 224, 223),
      Font = new Font("Consolas", 9)
    };
    layout.Controls.Add(log, 0, 2);

    worker = new Process {
      StartInfo = new ProcessStartInfo("node", "\"" + Path.Combine(root, "ops", "operator.mjs") + "\"") {
        WorkingDirectory = root,
        UseShellExecute = false,
        CreateNoWindow = true,
        RedirectStandardInput = true,
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        StandardOutputEncoding = System.Text.Encoding.UTF8,
        StandardErrorEncoding = System.Text.Encoding.UTF8
      },
      EnableRaisingEvents = true
    };
    worker.OutputDataReceived += (s, e) => { if (e.Data != null) UI(() => Receive(e.Data)); };
    worker.ErrorDataReceived += (s, e) => { if (e.Data != null) UI(() => Append(e.Data)); };
    worker.Exited += (s, e) => UI(() => { if (!closing) state.Text = "Supervisor encerrou. Feche e abra o painel novamente. Veja o log."; });
    Shown += (sender, args) => {
      try {
        worker.Start();
        worker.BeginOutputReadLine();
        worker.BeginErrorReadLine();
      } catch (Exception e) {
        state.Text = "Não foi possível iniciar Node. Instale as dependências com npm ci e reabra.";
        Append(e.Message);
      }
    };
    FormClosing += async (s, e) => {
      if (allowClose) return;
      e.Cancel = true;
      if (closing) return;
      closing = true;
      state.Text = "Encerrando o jogo deste painel com segurança…";
      Send("quit");
      bool ended = await Task.Run(() => { try { return worker.WaitForExit(30000); } catch { return true; } });
      if (ended) { allowClose = true; Close(); }
      else { closing = false; state.Text = "Operação ainda em andamento. Aguarde e tente fechar novamente; nenhum processo foi encerrado à força."; }
    };
  }

  void UpdateRegionButtons() {
    if (btnAdventure != null) {
      btnAdventure.BackColor = currentRegion == "adventure" ? Color.FromArgb(233, 186, 101) : Color.FromArgb(140, 182, 175);
    }
    if (btnTechnical != null) {
      btnTechnical.BackColor = currentRegion == "technical" ? Color.FromArgb(233, 186, 101) : Color.FromArgb(140, 182, 175);
    }
  }

  void UI(Action action) { try { if (IsHandleCreated && !IsDisposed) BeginInvoke(action); } catch { } }
  void Send(string action) {
    try {
      if (!worker.HasExited) {
        worker.StandardInput.WriteLine(json.Serialize(new Dictionary<string, string> { { "action", action }, { "region", currentRegion } }));
        worker.StandardInput.Flush();
      }
    } catch (Exception e) { Append(e.Message); }
  }
  void Append(string message) {
    log.AppendText(message + Environment.NewLine);
    if (log.Lines.Length > 160) log.Lines = new List<string>(log.Lines).GetRange(log.Lines.Length - 120, 120).ToArray();
    log.SelectionStart = log.TextLength;
    log.ScrollToCaret();
  }
  void Receive(string line) {
    try {
      var data = json.Deserialize<Dictionary<string, object>>(line);
      string type = Convert.ToString(data["type"]), message = Convert.ToString(data["message"]);
      if (data.ContainsKey("region")) {
        currentRegion = Convert.ToString(data["region"]);
        UpdateRegionButtons();
      }
      if (data.ContainsKey("regionName")) {
        regionBanner.Text = "Região selecionada: " + Convert.ToString(data["regionName"]);
      }
      if (type == "open") { Process.Start(new ProcessStartInfo(message) { UseShellExecute = true }); return; }
      if (type == "log") Append(message);
      else {
        state.Text = message;
        state.ForeColor = type == "error" ? Color.LightSalmon : Color.White;
      }
      if (data.ContainsKey("busy")) progress.Style = Convert.ToBoolean(data["busy"]) ? ProgressBarStyle.Marquee : ProgressBarStyle.Continuous;
    } catch { Append(line); }
  }

  [STAThread]
  static void Main(string[] args) {
    Application.EnableVisualStyles();
    Application.SetCompatibleTextRenderingDefault(false);
    string root = args.Length > 0 ? Path.GetFullPath(args[0]) : Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", ".."));
    Application.Run(new OperationPanel(root));
  }
}
