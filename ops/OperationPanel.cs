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
  Button btnContinent;
  ComboBox composeKind;
  TextBox composeX;
  TextBox composeZ;
  TextBox composeId;
  bool closing = false, allowClose = false;
  string currentRegion = "adventure";
  JavaScriptSerializer json = new JavaScriptSerializer();

  Button MakeButton(string text, int width, int height, Padding margin) {
    return new Button {
      Text = text,
      Width = width,
      Height = height,
      BackColor = Color.FromArgb(166, 219, 199),
      ForeColor = Color.FromArgb(20, 43, 40),
      FlatStyle = FlatStyle.Flat,
      Margin = margin
    };
  }

  OperationPanel(string root) {
    Text = "ISEKAI ADVENTURES · Operação e Autoria Local";
    ClientSize = new Size(680, 710);
    MinimumSize = new Size(620, 560);
    Font = new Font("Segoe UI", 10);
    BackColor = Color.FromArgb(23, 40, 52);
    ForeColor = Color.White;

    var layout = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 3 };
    layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 80));
    layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
    layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 150));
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

    var content = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(16, 6, 16, 6), AutoScroll = true };
    layout.Controls.Add(content, 0, 1);

    var actions = new[] {
      new[] { "Região: Jardim do Eco", "select-adventure" },
      new[] { "Região: Área técnica", "select-technical" },
      new[] { "Região: Continente", "select-continent" },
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
      var button = MakeButton(pair[0], 198, 38, new Padding(4));
      string command = pair[1];
      if (command == "select-adventure") btnAdventure = button;
      if (command == "select-technical") btnTechnical = button;
      if (command == "select-continent") btnContinent = button;
      button.Click += (s, e) => Send(command);
      content.Controls.Add(button);
    }
    UpdateRegionButtons();

    var composePanel = new FlowLayoutPanel { Width = 620, Height = 82, Margin = new Padding(4, 6, 4, 2) };
    composePanel.Controls.Add(new Label { Text = "Tipo:", AutoSize = true, Margin = new Padding(0, 6, 4, 4) });
    composeKind = new ComboBox { Width = 104, DropDownStyle = ComboBoxStyle.DropDownList, Margin = new Padding(0, 2, 10, 4) };
    composeKind.Items.AddRange(new object[] { "tree", "rock", "banner", "paving", "house", "arch", "box", "marker" });
    composeKind.SelectedIndex = 0;
    composePanel.Controls.Add(composeKind);
    composePanel.Controls.Add(new Label { Text = "X (m):", AutoSize = true, Margin = new Padding(0, 6, 4, 4) });
    composeX = new TextBox { Text = "0", Width = 58, Margin = new Padding(0, 2, 10, 4) };
    composePanel.Controls.Add(composeX);
    composePanel.Controls.Add(new Label { Text = "Z (m):", AutoSize = true, Margin = new Padding(0, 6, 4, 4) });
    composeZ = new TextBox { Text = "0", Width = 58, Margin = new Padding(0, 2, 10, 4) };
    composePanel.Controls.Add(composeZ);
    composePanel.Controls.Add(new Label { Text = "ID:", AutoSize = true, Margin = new Padding(0, 6, 4, 4) });
    composeId = new TextBox { Width = 166, Margin = new Padding(0, 2, 0, 4) };
    composePanel.Controls.Add(composeId);
    composePanel.SetFlowBreak(composeId, true);

    var addBtn = MakeButton("Adicionar em X,Z", 198, 34, new Padding(0, 4, 8, 2));
    addBtn.Click += (s, e) => Send("add", new Dictionary<string, string> {
      { "kind", Convert.ToString(composeKind.SelectedItem) },
      { "x", composeX.Text },
      { "z", composeZ.Text }
    });
    composePanel.Controls.Add(addBtn);

    var dupBtn = MakeButton("Duplicar ID p/ X,Z", 198, 34, new Padding(0, 4, 8, 2));
    dupBtn.Click += (s, e) => Send("duplicate", new Dictionary<string, string> {
      { "targetId", composeId.Text },
      { "x", composeX.Text },
      { "z", composeZ.Text }
    });
    composePanel.Controls.Add(dupBtn);

    var remBtn = MakeButton("Remover ID", 198, 34, new Padding(0, 4, 0, 2));
    remBtn.Click += (s, e) => Send("remove", new Dictionary<string, string> {
      { "targetId", composeId.Text }
    });
    composePanel.Controls.Add(remBtn);
    content.Controls.Add(composePanel);

    state = new Label { Text = "Abrindo supervisor local…", Width = 620, Height = 44, Margin = new Padding(4, 6, 4, 4) };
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
    if (btnContinent != null) {
      btnContinent.BackColor = currentRegion == "continent" ? Color.FromArgb(233, 186, 101) : Color.FromArgb(140, 182, 175);
    }
  }

  void UI(Action action) { try { if (IsHandleCreated && !IsDisposed) BeginInvoke(action); } catch { } }
  void Send(string action, Dictionary<string, string> extra = null) {
    try {
      if (!worker.HasExited) {
        var payload = new Dictionary<string, string> { { "action", action }, { "region", currentRegion } };
        if (extra != null) foreach (var kv in extra) payload[kv.Key] = kv.Value;
        worker.StandardInput.WriteLine(json.Serialize(payload));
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
