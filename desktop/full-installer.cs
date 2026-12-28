using System;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Drawing;
using System.Diagnostics;

internal static class CampusSetup {
  const string Archive = "HBESXY Campus-win32-x64-1.0.0.zip";
  const string Expected = "79a0fb64b2b28418aa311bc9636a59f348b8222f28b0cd54edaaabfac5bf9b80";
  const string Executable = "HBESXY-Campus.exe";
  static string Source {get{return Path.Combine(AppDomain.CurrentDomain.BaseDirectory, Archive);}}
  [STAThread] static int Main(string[] args) {
    if(args.Length==2 && args[0]=="--qa-install") {
      try {Install(args[1], (p,s)=>{}); return 0;}
      catch(Exception ex) {File.WriteAllText(args[1]+".error.txt",ex.ToString()); return 2;}
    }
    Application.EnableVisualStyles();
    Application.SetCompatibleTextRenderingDefault(false);
    if(!File.Exists(Source)){MessageBox.Show("请将完整 ZIP 文件与此安装程序放在同一个文件夹。不要单独发送本 EXE。","找不到安装数据",MessageBoxButtons.OK,MessageBoxIcon.Warning);return 1;}
    string target=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","HBESXY Campus Full");
    if(MessageBox.Show("安装完整离线版校园漫游（约 2.62 GiB）。\n\n安装目录：\n"+target+"\n\n安装后会提供桌面快捷方式。无需联网或管理员权限。\n是否继续？","湖北恩施学院数字校园 · 完整版",MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return 0;
    var form=new Form{Text="湖北恩施学院数字校园安装程序",ClientSize=new Size(520,130),StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,ControlBox=false};
    var label=new Label{Left=18,Top=19,Width=480,Height=32,Text="正在准备……"};
    var bar=new ProgressBar{Left=18,Top=60,Width=480,Height=26,Minimum=0,Maximum=100,Style=ProgressBarStyle.Continuous};
    form.Controls.Add(label);form.Controls.Add(bar);int result=1;
    form.Shown+=async delegate {
      try {
        await Task.Run(()=>Install(target,(p,s)=>form.BeginInvoke((Action)(()=>{bar.Value=Math.Min(100,Math.Max(0,p));label.Text=s;}))));
        try {
          var shellType=Type.GetTypeFromProgID("WScript.Shell");
          dynamic shell=Activator.CreateInstance(shellType);
          string shortcutFile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"湖北恩施学院数字校园 完整版.lnk");
          if(!File.Exists(shortcutFile)) {
            dynamic link=shell.CreateShortcut(shortcutFile);link.TargetPath=Path.Combine(target,Executable);link.WorkingDirectory=target;link.Description="湖北恩施学院数字校园 · 完整离线版";link.Save();
          }
        } catch { /* Installation succeeded; shortcut is optional. */ }
        result=0;
        if(MessageBox.Show("安装完成！\n"+target+"\n\n现在启动校园漫游吗？","安装完成",MessageBoxButtons.YesNo,MessageBoxIcon.Information)==DialogResult.Yes){
          Process.Start(new ProcessStartInfo{FileName=Path.Combine(target,Executable),WorkingDirectory=target});
        }
      } catch(Exception ex) {MessageBox.Show(ex.Message,"安装未完成",MessageBoxButtons.OK,MessageBoxIcon.Error);}
      form.Close();
    };
    Application.Run(form);return result;
  }
  static void Install(string destination,Action<int,string> progress) {
    string target=Path.GetFullPath(destination); if(Directory.Exists(target)||File.Exists(target))throw new IOException("安装位置已存在。为避免覆盖旧文件，程序未更改该目录："+target);
    if(!File.Exists(Source))throw new IOException("缺少完整离线 ZIP："+Source);
    var parent=Path.GetDirectoryName(target);Directory.CreateDirectory(parent);
    if(new DriveInfo(Path.GetPathRoot(target)).AvailableFreeSpace<ulongSafe())throw new IOException("目标磁盘可用空间不足，至少需要 4 GiB。");
    progress(0,"正在验证完整安装数据……");
    using(var f=File.OpenRead(Source)) using(var sha=SHA256.Create()) {
      var actual=BitConverter.ToString(sha.ComputeHash(f)).Replace("-","").ToLowerInvariant();
      if(actual!=Expected)throw new IOException("安装数据校验失败。请重新复制或下载原始 ZIP。");
    }
    string stage=target+".partial-"+Guid.NewGuid().ToString("N");Directory.CreateDirectory(stage);bool committed=false;
    try {
      using(var zip=ZipFile.OpenRead(Source)) {
        long total=zip.Entries.Sum(e=>e.Length),current=0; string prefix=stage+Path.DirectorySeparatorChar;
        foreach(var entry in zip.Entries) {
          string name=entry.FullName.Replace('/',Path.DirectorySeparatorChar);
          if(Path.IsPathRooted(name)||name.IndexOf(':')>=0)throw new InvalidDataException("非法压缩路径");
          var output=Path.GetFullPath(Path.Combine(stage,name));
          if(!output.StartsWith(prefix,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException("非法压缩路径");
          if(string.IsNullOrEmpty(entry.Name)){Directory.CreateDirectory(output);continue;}
          Directory.CreateDirectory(Path.GetDirectoryName(output));
          using(var source=entry.Open())using(var dest=new FileStream(output,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
            byte[] buf=new byte[1024*1024];int n;long next=0;
            while((n=source.Read(buf,0,buf.Length))>0){dest.Write(buf,0,n);current+=n;if(current>=next){progress(5+(int)(94.0*current/Math.Max(1,total)),"正在解压离线校园资源……");next=current+8*1024*1024;}}
          }
        }
      }
      if(!File.Exists(Path.Combine(stage,Executable))||!File.Exists(Path.Combine(stage,"resources","renderer","index.html")))throw new InvalidDataException("安装数据不完整");
      Directory.Move(stage,target);committed=true;progress(100,"安装完成");
    } finally {if(!committed&&Directory.Exists(stage))Directory.Delete(stage,true);}
  }
  static long ulongSafe(){return 4L*1024*1024*1024;}
}
