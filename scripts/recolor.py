"""Replace raw Tailwind palette classes with Matchline tokens inside className strings.
Usage: python3 recolor.py file...   Prints unhandled leftovers."""
import re, sys
ACC={'blue','indigo','sky','cyan','purple','violet','fuchsia','pink'}
POS={'green','emerald','lime'}; WAIT={'amber','yellow','orange'}; NEG={'red','rose'}
GRAY={'slate','gray','zinc','neutral','stone'}; SIG={'teal'}
COL='|'.join(sorted(ACC|POS|WAIT|NEG|GRAY|SIG))
CLS=re.compile(r'(?<![\w-])((?:[a-z0-9-]+:)*)(bg|text|border|ring|from|via|to|fill|stroke|divide|outline|placeholder|shadow|decoration|accent|caret|ring-offset|border-[lrtbxy])-('+COL+r'|white|black)(?:-(\d{2,3}))?(?:/(\d+))?(?![\w-])')
def fam(c):
    for n,s in (('acc',ACC),('positive',POS),('waiting',WAIT),('negative',NEG),('gray',GRAY),('signal',SIG)):
        if c in s: return n
    return c
def conv(m, ctx):
    pre,prop,col,shade,op=m.groups()
    shade=int(shade) if shade else None
    if 'dark:' in pre: return ''            # tokens already switch per theme
    f=fam(col); solidtext=ctx['white']
    bp = 'border' if prop.startswith('border') else prop
    side = prop[len('border'):] if prop.startswith('border-') else ''
    if prop in ('from','via','to'): return ''
    if col=='white':
        if bp=='text': return pre+'text-'+ctx['ontext']
        if bp=='bg': return pre+('bg-card' if not op else 'bg-card/'+op)
        if bp=='border': return pre+'border'+side+'-card'
        return pre+prop+'-card'
    if col=='black':
        if bp=='bg': return pre+'bg-overlay'
        return pre+prop+'-foreground'
    light = shade is not None and shade<=200
    mid = shade is not None and 300<=shade<=400
    if bp in ('ring','outline','ring-offset'):
        return pre+prop+'-'+('ring' if prop!='ring-offset' else 'background')
    if f=='gray':
        if bp=='bg': t='muted' if (shade or 0)<=200 else ('divider' if shade<=400 else ('muted-foreground' if shade<=600 else 'primary'))
        elif bp=='text': t='muted-foreground' if (shade or 0)<=600 else 'foreground'
        elif bp in ('border','divide'): t='border' if (shade or 0)<=200 else ('card-border' if shade<=300 else 'input')
        elif bp in ('fill','stroke'): t='muted-foreground'
        elif bp=='placeholder': t='muted-foreground'
        else: t='muted-foreground'
        return pre+prop+'-'+t
    if f=='acc':
        if bp=='bg':
            if light or (op and int(op)<=30): t='muted'
            elif mid: t='divider'
            else: t='primary' if not pre.endswith('hover:') else 'primary-hover'
            if pre.endswith('hover:') and t=='primary': t='primary-hover'
        elif bp=='text': t='muted-foreground' if light else 'foreground'
        elif bp in ('border','divide'): t='card-border' if (light or mid) else 'primary'
        elif bp in ('fill','stroke'): t='foreground'
        else: t='foreground'
        return pre+prop+'-'+t
    # status families and signal
    name = 'signal' if f=='signal' else 'status-'+f
    tint = 'signal-tint' if f=='signal' else 'status-'+f+'-bg'
    if f=='negative' and ctx['button']:
        name,tint='danger','danger-tint'
    if bp=='bg':
        if light or (op and int(op)<=30): t=tint
        elif solidtext: t=tint
        else: t=name
    elif bp=='text': t=name if not light else tint
    elif bp in ('border','divide'): t='transparent' if light or mid else name
    else: t=name
    return pre+prop+'-'+t
STR=re.compile(r'"([^"\n]*)"|`([^`]*)`|\'([^\'\n]*)\'')
def fix(s):
    def one(m):
        q=m.group(0)[0]; body=m.group(1) if m.group(1) is not None else (m.group(2) if m.group(2) is not None else m.group(3))
        if not CLS.search(body) and 'gradient' not in body: return m.group(0)
        solid = bool(re.search(r'(?<![\w:-])bg-(?:'+COL+r')-(?:[5-9]\d\d)(?![\w/-])|bg-(?:gradient|linear)-to',body))
        ctx={'white':solid and bool(re.search(r'(?<![\w:-])text-white\b',body)),'button':'hover:' in body or 'button' in body.lower()}
        # what should text-white become: on ink/primary bg -> primary-foreground; on status tint -> family color
        sb=re.search(r'(?<![\w:-])bg-('+COL+r')-[5-9]\d\d',body)
        g=re.search(r'from-('+COL+r')-(\d+)',body)
        famc = fam(sb.group(1)) if sb else (fam(g.group(1)) if g else 'acc')
        if famc in ('acc','gray'): ctx['ontext']='primary-foreground'; ctx['white']=False
        elif famc=='signal': ctx['ontext']='on-signal'; ctx['white']=False
        elif famc=='negative' and ctx['button']: ctx['ontext']='danger'
        else: ctx['ontext']='status-'+famc if solid else 'primary-foreground'
        if 'gradient' in body or 'bg-linear-to' in body:
            lightg = g and int(g.group(2))<=200
            # initials avatars and logo fallbacks: neutral grey, never a gradient (A6)
            if not lightg and 'justify-center' in body and 'font-bold' in body:
                lightg = True
            body=re.sub(r'(?<![\w-])((?:[a-z0-9-]+:)*)bg-(?:gradient|linear)-to-[a-z]+', lambda mm: '' if 'dark:' in mm.group(1) else mm.group(1)+('bg-muted' if lightg else 'bg-primary'), body)
            if lightg: ctx['ontext']='foreground'
        body=CLS.sub(lambda mm: conv(mm,ctx), body)
        body=re.sub(r'[ \t]{2,}',' ',body).strip() if q!='`' else re.sub(r' {2,}',' ',body)
        return q+body+q
    return STR.sub(one,s)
for p in sys.argv[1:]:
    s=open(p).read(); n=fix(s)
    if n!=s: open(p,'w').write(n)
    left=CLS.findall(n)
    if left: print(p,'LEFT',len(left))
