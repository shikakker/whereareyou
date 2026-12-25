import AppKit
import Darwin

let invalid = "Invalid or unsupported address"
func classify(_ value: String)->String {
    let s=value.trimmingCharacters(in:.whitespacesAndNewlines)
    guard !s.isEmpty,s.utf8.count<=64,s.unicodeScalars.allSatisfy({ "0123456789abcdefABCDEF:.".unicodeScalars.contains($0) }) else {return invalid}
    if !s.contains(":") {
        let p=s.split(separator:".",omittingEmptySubsequences:false)
        guard p.count==4 else{return invalid}
        var b:[UInt8]=[]
        for piece in p {
            guard piece.count<=3,!piece.isEmpty, (piece=="0" || piece.first != "0"),piece.allSatisfy({$0.isASCII && $0.isNumber}),let x=UInt8(piece) else{return invalid}
            b.append(x)
        }
        let a=b[0],q=b[1]
        if b==[0,0,0,0]{return "IPv4 / unspecified"}
        if a==10 || (a==172 && q>=16 && q<=31) || (a==192 && q==168){return "IPv4 / private"}
        if a==100 && q>=64 && q<=127{return "IPv4 / shared carrier space"}
        if a==127{return "IPv4 / loopback"}
        if a==169 && q==254{return "IPv4 / link-local"}
        if (a==192 && q==0 && b[2]==2)||(a==198 && q==51 && b[2]==100)||(a==203 && q==0 && b[2]==113){return "IPv4 / documentation"}
        if a==198 && (q==18 || q==19){return "IPv4 / benchmark testing"}
        if a>=224 && a<=239{return "IPv4 / multicast"}
        if a>=240 || a==0{return "IPv4 / reserved"}
        return "IPv4 / other; routability unknown"
    }
    guard !s.contains(".") else{return invalid}
    var addr=in6_addr()
    guard s.withCString({inet_pton(AF_INET6,$0,&addr)})==1 else{return invalid}
    let v=withUnsafeBytes(of:&addr){Array($0)}
    if v.allSatisfy({$0==0}){return "IPv6 / unspecified"}
    if v.prefix(15).allSatisfy({$0==0}) && v[15]==1{return "IPv6 / loopback"}
    if v.prefix(10).allSatisfy({$0==0}) && v[10]==255 && v[11]==255{return "IPv6 / mapped address; inspect IPv4 separately"}
    if v[0]==255{return "IPv6 / multicast"}
    if v[0]&254==252{return "IPv6 / unique-local"}
    if v[0]==254 && v[1]&192==128{return "IPv6 / link-local"}
    if Array(v.prefix(4))==[32,1,13,184]{return "IPv6 / documentation"}
    return "IPv6 / other; routability unknown"
}
func selfTest(_ path:String)->Int32 {
    guard let text=try? String(contentsOfFile:path,encoding:.utf8) else{return 3}
    var n=0
    for line in text.split(whereSeparator:{$0.isNewline}) {
        if line.hasPrefix("#"){continue}
        let parts=line.split(separator:"|",omittingEmptySubsequences:false)
        guard parts.count==2,classify(String(parts[0]))==String(parts[1]) else{
            fputs("Fixture failed at case \(n+1)\n",stderr);return 2
        }
        n+=1
    }
    print("PASS \(n) synthetic fixtures");return n>0 ? 0 : 3
}
final class AppDelegate:NSObject,NSApplicationDelegate,NSTextFieldDelegate {
    private var window:NSWindow!
    private let input=NSTextField(string:"")
    private let result=NSTextField(wrappingLabelWithString:"No result")
    private let copyButton=NSButton(title:"Copy category only",target:nil,action:nil)
    private var note=""
    func applicationDidFinishLaunching(_ notification:Notification) {
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:530,height:365),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title="WhereAreYou — Desktop";window.minSize=NSSize(width:470,height:340)
        let title=NSTextField(labelWithString:"WhereAreYou");title.font=NSFont.systemFont(ofSize:30,weight:.bold)
        let intro=NSTextField(wrappingLabelWithString:"Offline address review. Enter an address manually. No device discovery, GPS or network request.")
        let inputLabel=NSTextField(labelWithString:"IPv4 or IPv6 address (not saved)")
        input.placeholderString="e.g. 192.0.2.1";input.setAccessibilityLabel("Address to classify");input.delegate=self
        let review=NSButton(title:"Review",target:self,action:#selector(reviewAddress))
        review.keyEquivalent="\r"
        let clear=NSButton(title:"Clear",target:self,action:#selector(clearAddress))
        copyButton.target=self;copyButton.action=#selector(copyNote);copyButton.isEnabled=false
        let buttons=NSStackView(views:[review,clear,copyButton]);buttons.orientation = .horizontal;buttons.spacing=8
        let footer=NSTextField(wrappingLabelWithString:"Categories are descriptive, not proof of identity, location or public reachability.")
        footer.textColor = .secondaryLabelColor
        let stack=NSStackView(views:[title,intro,inputLabel,input,buttons,result,footer])
        stack.orientation = .vertical;stack.alignment = .leading;stack.spacing=12;stack.translatesAutoresizingMaskIntoConstraints=false
        let container=NSView();container.addSubview(stack);window.contentView=container
        NSLayoutConstraint.activate([stack.leadingAnchor.constraint(equalTo:container.leadingAnchor,constant:24),stack.trailingAnchor.constraint(equalTo:container.trailingAnchor,constant:-24),stack.topAnchor.constraint(equalTo:container.topAnchor,constant:24),input.widthAnchor.constraint(equalTo:stack.widthAnchor),intro.widthAnchor.constraint(equalTo:stack.widthAnchor),result.widthAnchor.constraint(equalTo:stack.widthAnchor),footer.widthAnchor.constraint(equalTo:stack.widthAnchor)])
        window.center();window.makeKeyAndOrderFront(nil);window.makeFirstResponder(input);NSApp.activate(ignoringOtherApps:true)
    }
    func controlTextDidChange(_ notification:Notification){invalidate()}
    private func invalidate(){note="";result.stringValue="No result";copyButton.isEnabled=false}
    @objc private func reviewAddress(){let category=classify(input.stringValue);result.stringValue=category;note=category==invalid ? "" : "WhereAreYou offline review: "+category+". Full address not included.";copyButton.isEnabled = !note.isEmpty}
    @objc private func clearAddress(){input.stringValue="";invalidate();window.makeFirstResponder(input)}
    @objc private func copyNote(){guard !note.isEmpty else{return};let p=NSPasteboard.general;p.clearContents();result.stringValue=p.setString(note,forType:.string) ? "Category copied. Full address not included." : "Clipboard unavailable."}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{return true}
}
let args=CommandLine.arguments
if args.count==3 && args[1]=="--self-test"{exit(selfTest(args[2]))}
if args.count != 1 {exit(1)}
let app=NSApplication.shared
let delegate=AppDelegate()
app.delegate=delegate
app.setActivationPolicy(.regular)
app.run()
