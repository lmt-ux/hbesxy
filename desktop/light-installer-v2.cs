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

internal static class SetupV2 {
  const string Expected = "d9365ee2f814cefbef3f6e5833ab7228506db1af5302612cc8e176a036e195cf";
  const string Magic="HBESXYL2";
  const string Executable="HBESXY-Campus-Light.exe";
  static string Dest {get{return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","HBESXY Campus Light");}}
  static string Source {get{return Application.ExecutablePath;}}
  [STAThread] static int Main(string[] args) {
    bool cli=args.Length==1&&args[0]=="--install-current-user";
    using(var mutex=new Mutex(false,@"Local\HBESXYCampusLightSetupV2")) {
      bool acquired=false;
      try {
        try {acquired=mutex.WaitOne(0);}catch(AbandonedMutexException){acquired=true;}
        if(!acquired){if(!cli)MessageBox.Show("校园安装程序已经在运行，请等待第一次安装完成。","安装正在进行");return 3;}
        if(cli){Install(Dest,(p,s)=>{});CreateShortcut(Dest);return 0;}
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        if(Directory.Exists(Dest)) {
          if(IsInstalled(Dest)) {
            if(MessageBox.Show("校园轻量版已安装。现在打开吗？","湖北恩施学院数字校园",MessageBoxButtons.YesNo)==DialogResult.Yes)Open(Dest);
            return 0;
          }
          MessageBox.Show("安装目录已有其他内容，程序不会覆盖：\n"+Dest,"无法安全安装");return 2;
        }
        if(MessageBox.Show("安装湖北恩施学院数字校园轻量版（约 874 MiB）。\n\n文件将安装到：\n"+Dest+"\n\n无需联网或管理员权限。是否继续？","湖北恩施学院数字校园",MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return 0;
        var form=new Form{Text="湖北恩施学院数字校园 · 离线安装",ClientSize=new Size(510,130),StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,ControlBox=false};
        var label=new Label{Left=20,Top=18,Width=470,Height=32,Text="正在准备……"};var bar=new ProgressBar{Left=20,Top=57,Width=470,Height=26,Minimum=0,Maximum=100};
        form.Controls.Add(label);form.Controls.Add(bar);int result=1;
        form.Shown+=async delegate {
          try{
            await Task.Run(()=>Install(Dest,(p,s)=>form.BeginInvoke((Action)(()=>{bar.Value=Math.Min(100,p);label.Text=s;}))));
            CreateShortcut(Dest); result=0;
            if(MessageBox.Show("安装成功！可以通过桌面快捷方式打开。\n\n现在进入校园吗？","安装完成",MessageBoxButtons.YesNo,MessageBoxIcon.Information)==DialogResult.Yes)Open(Dest);
          }catch(Exception ex){MessageBox.Show(ex.Message,"安装未完成",MessageBoxButtons.OK,MessageBoxIcon.Error);}
          form.Close();
        };
        Application.Run(form);return result;
      }catch(Exception ex){
        if(cli){try{File.WriteAllText(Path.Combine(Path.GetDirectoryName(Source),"light-setup-error.txt"),ex.ToString());}catch{}}
        else MessageBox.Show(ex.Message,"安装未完成",MessageBoxButtons.OK,MessageBoxIcon.Error);
        return 2;
      }finally{if(acquired)mutex.ReleaseMutex();}
    }
  }
  static bool IsInstalled(string target) {
    return File.Exists(Path.Combine(target,Executable)) && File.Exists(Path.Combine(target,"resources","renderer-light","index.html")) &&
      File.Exists(Path.Combine(target,"install-receipt.txt")) && File.ReadAllText(Path.Combine(target,"install-receipt.txt")).Contains(Expected);
  }
  static void Open(string target){Process.Start(new ProcessStartInfo{FileName=Path.Combine(target,Executable),WorkingDirectory=target});}
  static void CreateShortcut(string target) {
    dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
    string shortcut=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"湖北恩施学院数字校园 轻量版.lnk");
    if(File.Exists(shortcut)){
      dynamic existing=shell.CreateShortcut(shortcut);
      if(!string.Equals((string)existing.TargetPath,Path.Combine(target,Executable),StringComparison.OrdinalIgnoreCase))throw new IOException("安装成功，但桌面存在同名的其他快捷方式，未覆盖。请从安装目录打开。");
      return;
    }
    dynamic link=shell.CreateShortcut(shortcut);link.TargetPath=Path.Combine(target,Executable);link.WorkingDirectory=target;link.Description="湖北恩施学院数字校园 · 离线轻量版";link.Save();
  }
  static void Install(string destination,Action<int,string> progress) {
    string target=Path.GetFullPath(destination);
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
          File.WriteAllText(Path.Combine(stage,"install-receipt.txt"),"HBESXY Campus Light v1.0\nPayload SHA256: "+Expected+"\nInstalled: "+DateTime.Now.ToString("s")+"\n");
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
