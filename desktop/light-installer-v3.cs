using System;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Drawing;
using System.Diagnostics;
using System.Text;
using System.Text.RegularExpressions;

internal static class SetupV3 {
  const string Expected = "d9365ee2f814cefbef3f6e5833ab7228506db1af5302612cc8e176a036e195cf";
  const string Magic="HBESXYL3";
  const string Executable="HBESXY-Campus-Light.exe";
  const string AppFolder="HBESXY Campus Light";
  static string DefaultDest {get{return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs",AppFolder);}}
  static string Source {get{return Application.ExecutablePath;}}
  [STAThread] static int Main(string[] args) {
    bool qaInstall=args.Length==3&&args[0]=="--qa-gui-install";
    bool qaCancel=args.Length==2&&args[0]=="--qa-gui-cancel";
    bool qa=qaInstall||qaCancel;
    using(var mutex=new Mutex(false,@"Local\HBESXYCampusLightSetupV2")){
      bool acquired=false;
      try{
        try{acquired=mutex.WaitOne(0);}catch(AbandonedMutexException){acquired=true;}
        if(!acquired){if(!qa)MessageBox.Show("校园安装程序正在运行，请等待第一次安装完成。","安装正在进行",MessageBoxButtons.OK,MessageBoxIcon.Information);return 3;}
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        return ShowInstaller(qaInstall,qaCancel,qa?args[1]:DefaultDest,qaInstall?args[2]:null);
      }catch(Exception ex){
        if(qa){try{File.WriteAllText(Path.Combine(Path.GetDirectoryName(Source),"light-setup-v3-qa-error.txt"),ex.ToString());}catch{}}
        else MessageBox.Show(ex.Message,"安装未完成",MessageBoxButtons.OK,MessageBoxIcon.Error);
        return 2;
      }finally{if(acquired)mutex.ReleaseMutex();}
    }
  }
  static int ShowInstaller(bool qaInstall,bool qaCancel,string initial,string qaShortcut) {
    bool qa=qaInstall||qaCancel;
    var form=new Form {Text="湖北恩施学院数字校园 · 轻量版安装",ClientSize=new Size(700,350),Font=new Font("Microsoft YaHei UI",10),StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,AutoScaleMode=AutoScaleMode.Dpi};
    if(qa){form.ShowInTaskbar=false;form.Opacity=0;}
    var title=new Label {Left=24,Top=20,Width=650,Height=35,Text="选择安装位置",Font=new Font(form.Font.FontFamily,17,FontStyle.Bold)};
    var subtitle=new Label {Left=24,Top=60,Width=650,Height=34,Text="校园轻量离线版 · Windows x64 · 安装约 874 MiB，无需联网或管理员权限"};
    var prompt=new Label {Left=24,Top=108,Width=650,Height=24,Text="最终安装目录（可直接编辑，也可浏览选择父目录）："};
    var input=new TextBox {Left=24,Top=139,Width=530,Height=35,Text=initial};
    var browse=new Button {Left=564,Top=137,Width=112,Height=34,Text="浏览…"};
    var pathLabel=new Label {Left=24,Top=180,Width=650,Height=50,AutoEllipsis=true};
    var shortcutBox=new CheckBox {Left=24,Top=238,Width=290,Height=26,Text="创建桌面快捷方式",Checked=true};
    var spaceLabel=new Label {Left=330,Top=238,Width=350,Height=27,Text="建议预留 2 GiB 磁盘空间"};
    var progress=new ProgressBar {Left=24,Top=275,Width=650,Height=16,Minimum=0,Maximum=100,Visible=false};
    var install=new Button {Left=424,Top=308,Width=120,Height=34,Text="安装"};
    var cancel=new Button {Left=554,Top=308,Width=120,Height=34,Text="取消"};
    form.Controls.AddRange(new Control[]{title,subtitle,prompt,input,browse,pathLabel,shortcutBox,spaceLabel,progress,install,cancel});
    form.AcceptButton=install;form.CancelButton=cancel;
    int result=0;bool busy=false;string selected=null;bool existing=false;
    Action refresh=()=>{
      string error;bool compatible;
      if(TryDestination(input.Text,out selected,out compatible,out error)){
        existing=compatible;pathLabel.ForeColor=SystemColors.ControlText;
        pathLabel.Text=(compatible?"已安装，打开现有应用（不会覆盖）：\n":"将创建并安装至：\n")+selected;
        install.Text=compatible?"打开现有应用":"安装";install.Enabled=true;
      }else{existing=false;selected=null;pathLabel.ForeColor=Color.Firebrick;pathLabel.Text=error;install.Text="安装";install.Enabled=false;}
    };
    input.TextChanged+=delegate{if(!busy)refresh();};
    browse.Click+=delegate{
      using(var picker=new FolderBrowserDialog{Description="选择校园应用的父目录。安装器会自动添加专用的 HBESXY Campus Light 子目录。",ShowNewFolderButton=true}){
        try{string parent=Path.GetDirectoryName(Path.GetFullPath(input.Text));if(Directory.Exists(parent))picker.SelectedPath=parent;}catch{}
        if(picker.ShowDialog(form)==DialogResult.OK){
          string folder=picker.SelectedPath;
          input.Text=string.Equals(Path.GetFileName(folder.TrimEnd(Path.DirectorySeparatorChar)),AppFolder,StringComparison.OrdinalIgnoreCase)?folder:Path.Combine(folder,AppFolder);
        }
      }
    };
    cancel.Click+=delegate{if(!busy){result=0;form.Close();}};
    form.FormClosing+=delegate(object sender,FormClosingEventArgs e){if(busy)e.Cancel=true;};
    install.Click+=async delegate{
      if(busy)return;refresh();if(selected==null)return;
      string target=selected;
      if(existing){
        if(qa){result=5;form.Close();return;}
        if(MessageBox.Show(form,"这个目录已经安装了相同版本的校园应用。\n"+target+"\n\n现在打开吗？","已安装",MessageBoxButtons.YesNo,MessageBoxIcon.Information)==DialogResult.Yes){Open(target);form.Close();}
        return;
      }
      bool makeShortcut=shortcutBox.Checked;
      busy=true;install.Enabled=false;cancel.Enabled=false;input.Enabled=false;browse.Enabled=false;shortcutBox.Enabled=false;progress.Visible=true;pathLabel.ForeColor=SystemColors.ControlText;pathLabel.Text="正在校验离线安装数据……";
      try {
        await Task.Run(()=>Install(target,(p,s)=>form.BeginInvoke((Action)(()=>{progress.Value=Math.Min(100,Math.Max(0,p));pathLabel.Text=s+"\n"+target;}))));
        string shortcut=null;string warning=null;
        if(makeShortcut){try{shortcut=CreateShortcut(target,qaShortcut);}catch(Exception ex){warning=ex.Message;}}
        busy=false;result=0;
        if(qa){if(makeShortcut&&shortcut==null){result=6;}form.Close();return;}
        string detail=shortcut!=null?"\n桌面快捷方式："+Path.GetFileNameWithoutExtension(shortcut):warning!=null?"\n安装成功，快捷方式未创建："+warning:"";
        if(MessageBox.Show(form,"安装成功！\n"+target+detail+"\n\n现在进入校园吗？","安装完成",MessageBoxButtons.YesNo,MessageBoxIcon.Information)==DialogResult.Yes)Open(target);
        form.Close();
      }catch(Exception ex){
        busy=false;result=2;
        if(qa){pathLabel.Text=ex.Message;form.Close();return;}
        MessageBox.Show(form,ex.Message,"安装未完成",MessageBoxButtons.OK,MessageBoxIcon.Error);
        cancel.Enabled=true;input.Enabled=true;browse.Enabled=true;shortcutBox.Enabled=true;progress.Visible=false;refresh();
      }
    };
    refresh();
    if(qa)form.Shown+=delegate{
      form.BeginInvoke((Action)(()=>{
        if(qaCancel){cancel.PerformClick();return;}
        if(!install.Enabled){result=4;form.Close();return;}
        install.PerformClick();
      }));
    };
    Application.Run(form);return result;
  }
  static bool TryDestination(string raw,out string target,out bool compatible,out string error) {
    target=null;compatible=false;error=null;
    try{
      string value=(raw??"").Trim();
      if(!Regex.IsMatch(value,@"^[A-Za-z]:[\\/]")){error="请输入本机磁盘上的绝对路径，例如 D:\\3D 校园\\HBESXY Campus Light。";return false;}
      string normal=Path.GetFullPath(value);
      string root=Path.GetPathRoot(normal);
      if(string.Equals(normal.TrimEnd(Path.DirectorySeparatorChar),root.TrimEnd(Path.DirectorySeparatorChar),StringComparison.OrdinalIgnoreCase)){error="不能直接安装到磁盘根目录，请选择一个专用应用子目录。";return false;}
      normal=normal.TrimEnd(Path.DirectorySeparatorChar,Path.AltDirectorySeparatorChar);
      if(normal.Length>180){error="路径过长，请选择更短的安装位置（180 字符以内）。";return false;}
      if(File.Exists(normal)){error="这个路径是文件，不是可安装的目录。";return false;}
      if(Directory.Exists(normal)){
        if(IsInstalled(normal)){target=normal;compatible=true;return true;}
        error="该目录已存在，且不是可识别的校园安装。为保护已有文件，请编辑为新子目录，或使用浏览选取父目录。";return false;
      }
      string parent=Path.GetDirectoryName(normal);
      while(parent!=null&&!Directory.Exists(parent)){
        if(File.Exists(parent)){error="安装路径的上级位置是文件，请另选目录。";return false;}
        parent=Path.GetDirectoryName(parent);
      }
      if(parent==null){error="找不到所选磁盘，请选择有效的本机磁盘。";return false;}
      target=normal;return true;
    }catch(Exception){error="安装路径无效或无法访问，请选择另一个本机目录。";return false;}
  }
  static bool IsInstalled(string target){
    try{return File.Exists(Path.Combine(target,Executable))&&File.Exists(Path.Combine(target,"resources","renderer-light","index.html"))&&File.Exists(Path.Combine(target,"install-receipt.txt"))&&File.ReadAllText(Path.Combine(target,"install-receipt.txt")).Contains(Expected);}
    catch{return false;}
  }
  static void Open(string target){Process.Start(new ProcessStartInfo{FileName=Path.Combine(target,Executable),WorkingDirectory=target});}
  static string CreateShortcut(string target,string qaShortcut){
    dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
    string exe=Path.Combine(target,Executable);
    string shortcut;
    if(qaShortcut!=null){shortcut=Path.GetFullPath(qaShortcut);if(!string.Equals(Path.GetExtension(shortcut),".lnk",StringComparison.OrdinalIgnoreCase))throw new IOException("测试快捷方式扩展名无效");}
    else shortcut=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"湖北恩施学院数字校园 轻量版.lnk");
    if(File.Exists(shortcut)){
      dynamic existing=shell.CreateShortcut(shortcut);
      if(string.Equals((string)existing.TargetPath,exe,StringComparison.OrdinalIgnoreCase))return shortcut;
      if(qaShortcut!=null)throw new IOException("测试快捷方式已存在，未覆盖");
      shortcut=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"湖北恩施学院数字校园 轻量版（自定义目录）.lnk");
      if(File.Exists(shortcut)){
        dynamic other=shell.CreateShortcut(shortcut);
        if(string.Equals((string)other.TargetPath,exe,StringComparison.OrdinalIgnoreCase))return shortcut;
        shortcut=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"湖北恩施学院数字校园 轻量版-"+Guid.NewGuid().ToString("N").Substring(0,8)+".lnk");
      }
    }
    dynamic link=shell.CreateShortcut(shortcut);link.TargetPath=exe;link.WorkingDirectory=target;link.Description="湖北恩施学院数字校园 · 离线轻量版";link.Save();return shortcut;
  }

  static void Install(string destination,Action<int,string> progress) {
    string target;bool compatible;string problem;if(!TryDestination(destination,out target,out compatible,out problem))throw new IOException(problem);
    if(Directory.Exists(target)||File.Exists(target)){
      if(IsInstalled(target))return;
      throw new IOException("安装位置已有其他文件，未覆盖："+target);
    }
    string parent=Path.GetDirectoryName(target);Directory.CreateDirectory(parent);
    if(new DriveInfo(Path.GetPathRoot(target)).AvailableFreeSpace<2L*1024*1024*1024)throw new IOException("安装至少需要 2 GiB 可用磁盘空间。");
    progress(0,"正在校验内嵌离线资源……");
    using(var file=new FileStream(Source,FileMode.Open,FileAccess.Read,FileShare.Read))
    using(var reader=new BinaryReader(file,Encoding.ASCII,true)) {
      if(file.Length<24)throw new InvalidDataException("安装数据不完整");
      file.Seek(-24,SeekOrigin.End);
      string magic=Encoding.ASCII.GetString(reader.ReadBytes(8));long start=reader.ReadInt64(),length=reader.ReadInt64();
      if(magic!=Magic||start<=0||length<=0||start!=file.Length-24-length)throw new InvalidDataException("安装数据不完整，请重新复制安装文件。");
      using(var payload=new SliceStream(file,start,length)) {
        using(var sha=SHA256.Create()){
          string actual=BitConverter.ToString(sha.ComputeHash(payload)).Replace("-","").ToLowerInvariant();
          if(actual!=Expected)throw new InvalidDataException("安装文件校验失败，请重新复制完整 EXE。");
        }
        payload.Position=0;
        string stage=target+".partial-"+Guid.NewGuid().ToString("N");Directory.CreateDirectory(stage);bool committed=false;
        try {
          using(var zip=new ZipArchive(payload,ZipArchiveMode.Read,true)){
            long total=zip.Entries.Sum(e=>e.Length),current=0,next=0;string prefix=stage+Path.DirectorySeparatorChar;
            foreach(var entry in zip.Entries) {
              string name=entry.FullName.Replace('/',Path.DirectorySeparatorChar);
              if(Path.IsPathRooted(name)||name.IndexOf(':')>=0)throw new InvalidDataException("非法压缩路径");
              string output=Path.GetFullPath(Path.Combine(stage,name));
              if(!output.StartsWith(prefix,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException("非法压缩路径");
              if(string.IsNullOrEmpty(entry.Name)){Directory.CreateDirectory(output);continue;}
              Directory.CreateDirectory(Path.GetDirectoryName(output));
              using(var source=entry.Open())using(var dest=new FileStream(output,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                byte[] buf=new byte[1024*1024];int n;while((n=source.Read(buf,0,buf.Length))>0){dest.Write(buf,0,n);current+=n;if(current>=next){progress(5+(int)(94.0*current/Math.Max(1,total)),"正在解压校园模型和纹理……");next=current+8*1024*1024;}}
              }
            }
          }
          if(!File.Exists(Path.Combine(stage,Executable))||!File.Exists(Path.Combine(stage,"resources","renderer-light","index.html")))throw new InvalidDataException("安装数据不完整");
          File.WriteAllText(Path.Combine(stage,"install-receipt.txt"),"HBESXY Campus Light v1.0 (Setup v3)\nPayload SHA256: "+Expected+"\nInstalled: "+DateTime.Now.ToString("s")+"\n");
          File.WriteAllText(Path.Combine(stage,"卸载说明.txt"),"退出校园程序。删除本安装目录以及桌面上的“湖北恩施学院数字校园 轻量版”快捷方式即可卸载应用。此安装程序不会更改系统防火墙或注册表。");
          Directory.Move(stage,target);committed=true;progress(100,"安装完成");
        }finally{if(!committed&&Directory.Exists(stage))Directory.Delete(stage,true);}
      }
    }
  }
  sealed class SliceStream : Stream {
    Stream file;long start,length,position;
    public SliceStream(Stream file,long start,long length){this.file=file;this.start=start;this.length=length;}
    public override bool CanRead{get{return true;}}public override bool CanSeek{get{return true;}}public override bool CanWrite{get{return false;}}
    public override long Length{get{return length;}}public override long Position{get{return position;}set{Seek(value,SeekOrigin.Begin);}}
    public override int Read(byte[] buffer,int offset,int count){if(position>=length)return 0;file.Position=start+position;int n=file.Read(buffer,offset,(int)Math.Min(count,length-position));position+=n;return n;}
    public override long Seek(long offset,SeekOrigin origin){long target=origin==SeekOrigin.Begin?offset:origin==SeekOrigin.Current?position+offset:length+offset;if(target<0)throw new IOException("Invalid seek");position=target;return position;}
    public override void Flush(){} public override void SetLength(long value){throw new NotSupportedException();}
    public override void Write(byte[] buffer,int offset,int count){throw new NotSupportedException();}
  }
}
