using System;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;
using System.Windows.Forms;

internal static class AddressRules {
    internal const string Invalid = "Invalid or unsupported address";
    internal static string Classify(string value) {
        string s=(value ?? "").Trim();
        if (s.Length==0 || s.Length>64 || !Regex.IsMatch(s, @"\A[0-9A-Fa-f:.]+\z")) return Invalid;
        if (!s.Contains(":")) {
            string[] p=s.Split('.');
            if (p.Length!=4) return Invalid;
            byte[] b=new byte[4];
            for(int i=0;i<4;i++) if(!Regex.IsMatch(p[i],@"\A(0|[1-9][0-9]{0,2})\z") || !byte.TryParse(p[i],out b[i]))return Invalid;
            int a=b[0], q=b[1];
            if(a==0 && q==0 && b[2]==0 && b[3]==0)return "IPv4 / unspecified";
            if(a==10 || (a==172 && q>=16 && q<=31) || (a==192 && q==168)) return "IPv4 / private";
            if(a==100 && q>=64 && q<=127)return "IPv4 / shared carrier space";
            if(a==127)return "IPv4 / loopback";
            if(a==169 && q==254)return "IPv4 / link-local";
            if((a==192 && q==0 && b[2]==2)||(a==198 && q==51 && b[2]==100)||(a==203 && q==0 && b[2]==113))return "IPv4 / documentation";
            if(a==198&&(q==18||q==19))return "IPv4 / benchmark testing";
            if(a>=224&&a<=239)return "IPv4 / multicast";
            if(a>=240||a==0)return "IPv4 / reserved";
            return "IPv4 / other; routability unknown";
        }
        if(s.Contains("."))return Invalid;
        IPAddress ip;
        if(!IPAddress.TryParse(s,out ip)||ip.AddressFamily!=AddressFamily.InterNetworkV6)return Invalid;
        byte[] v=ip.GetAddressBytes();
        if(ip.Equals(IPAddress.IPv6Any))return "IPv6 / unspecified";
        if(ip.Equals(IPAddress.IPv6Loopback))return "IPv6 / loopback";
        if(ip.IsIPv4MappedToIPv6)return "IPv6 / mapped address; inspect IPv4 separately";
        if(v[0]==255)return "IPv6 / multicast";
        if((v[0]&254)==252)return "IPv6 / unique-local";
        if(v[0]==254&&(v[1]&192)==128)return "IPv6 / link-local";
        if(v[0]==32&&v[1]==1&&v[2]==13&&v[3]==184)return "IPv6 / documentation";
        return "IPv6 / other; routability unknown";
    }
    internal static int Test(string file) {
        int n=0;
        foreach(var line in File.ReadAllLines(file)) {
            if(line.StartsWith("#")||line.Length==0)continue;
            var parts=line.Split('|');
            if(parts.Length!=2||Classify(parts[0])!=parts[1]){
                Console.Error.WriteLine("Fixture failed at case "+(n+1));return 2;
            } n++;
        }
        Console.WriteLine("PASS "+n+" synthetic fixtures");return n>0?0:3;
    }
}
internal sealed class MainWindow:Form {
    readonly TextBox value=new TextBox();
    readonly Label output=new Label();
    readonly Button copy=new Button();
    string note="";
    internal MainWindow(){
        Text="WhereAreYou — Desktop";
        StartPosition=FormStartPosition.CenterScreen;
        MinimumSize=new Size(500,365); Size=new Size(550,390);
        Font=new Font("Segoe UI",10); BackColor=Color.White;
        var stack=new TableLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(24),ColumnCount=1,RowCount=7,AutoSize=true};
        stack.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
        var title=new Label{Text="WhereAreYou",Font=new Font("Segoe UI",24,FontStyle.Bold),AutoSize=true};
        var description=new Label{Text="Offline address review. Paste an address manually. No device discovery, GPS or network request.",MaximumSize=new Size(470,0),AutoSize=true};
        var inputLabel=new Label{Text="IPv4 or IPv6 address (not saved)",AutoSize=true};
        value.Dock=DockStyle.Top; value.MaxLength=64;value.AccessibleName="Address to classify";
        output.Text="No result";output.AutoSize=true;output.MaximumSize=new Size(470,0);output.AccessibleName="Address category";
        var buttons=new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true,WrapContents=true};
        var review=new Button{Text="Review",AutoSize=true}; var clear=new Button{Text="Clear",AutoSize=true};
        copy.Text="Copy category only";copy.AutoSize=true;copy.Enabled=false;
        review.Click+=(o,e)=>{var result=AddressRules.Classify(value.Text);note=result==AddressRules.Invalid?"":"WhereAreYou offline review: "+result+". Full address not included.";output.Text=result;copy.Enabled=note.Length>0;};
        clear.Click+=(o,e)=>{value.Clear();value.Focus();};
        value.TextChanged+=(o,e)=>{note="";output.Text="No result";copy.Enabled=false;};
        copy.Click+=(o,e)=>{if(note.Length>0)try{Clipboard.SetText(note);output.Text="Category copied. Full address not included.";}catch{output.Text="Clipboard unavailable.";}};
        buttons.Controls.Add(review);buttons.Controls.Add(clear);buttons.Controls.Add(copy);
        var footer=new Label{Text="Categories are descriptive, not a proof of identity, location or public reachability.",AutoSize=true,MaximumSize=new Size(470,0)};
        stack.Controls.Add(title);stack.Controls.Add(description);stack.Controls.Add(inputLabel);stack.Controls.Add(value);stack.Controls.Add(buttons);stack.Controls.Add(output);stack.Controls.Add(footer);
        Controls.Add(stack); AcceptButton=review;
    }
}
internal static class Program {
 [STAThread] static int Main(string[] args) {
    if(args.Length==2&&args[0]=="--self-test")return AddressRules.Test(args[1]);
    if(args.Length!=0)return 1;
    Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
    Application.Run(new MainWindow()); return 0;
 }
}
