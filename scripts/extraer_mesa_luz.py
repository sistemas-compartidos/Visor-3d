"""Extrae los programas Flex de Mesa de Luz Emi para el visor y las etiquetas."""
from pathlib import Path
import ast
import json
import xml.etree.ElementTree as ET

SOURCE = Path(r'G:\Mi unidad\Produccion\Maquinas\Flex\Archivos Corte\A Medida\Bongiovanni\Mesa de Luz')
OUT = Path(__file__).resolve().parents[1] / 'src' / 'mesa-luz-data.json'

def value(s, variables):
    if s is None: return None
    try: return float(s.strip())
    except ValueError: pass
    def calc(n):
        if isinstance(n, ast.Expression): return calc(n.body)
        if isinstance(n, ast.Constant) and isinstance(n.value, (float, int)): return n.value
        if isinstance(n, ast.Name) and n.id in variables: return variables[n.id]
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.USub): return -calc(n.operand)
        if isinstance(n, ast.BinOp) and isinstance(n.op, (ast.Add, ast.Sub, ast.Mult, ast.Div)):
            a,b=calc(n.left),calc(n.right)
            if isinstance(n.op,ast.Add): return a+b
            if isinstance(n.op,ast.Sub): return a-b
            if isinstance(n.op,ast.Mult): return a*b
            return a/b
        raise ValueError(s)
    return float(calc(ast.parse(s.strip(),mode='eval')))

def parse(path):
    root=ET.parse(path).getroot(); p=root.find('PANEL')
    L=float(p.findtext('PanelLength')); W=float(p.findtext('PanelWidth')); T=float(p.findtext('PanelThickness'))
    variables={'L':L,'W':W,'T':T}; ops=[]
    for c in root.findall('CAD'):
        if c.findtext('Enable') != '1': continue
        kind=c.findtext('TypeName'); op={'type':kind}
        for key,tag in [('x','X1'),('y','Y1'),('diameter','Diameter'),('depth','Depth'),('quadrant','Quadrant'),('width','Width'),('x1','BeginX'),('y1','BeginY'),('x2','EndX'),('y2','EndY')]:
            if c.findtext(tag) is not None: op[key]=value(c.findtext(tag),variables)
        if kind=='Path':
            op['vertices']=[{'kind':v.tag,'x':value(v.findtext('X1'),variables),'y':value(v.findtext('Y1'),variables),'radius':value(v.findtext('Radius'),variables)} for v in c.findall('./Vertexes/*')]
        ops.append(op)
    return {'length':L,'width':W,'thickness':T,'operations':ops}

def main():
    files=sorted(SOURCE.glob('*.xml'))
    assert len(files)==10, [f.name for f in files]
    OUT.write_text(json.dumps({'programs':{f.stem:parse(f) for f in files}},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('Extraidos',len(files),'programas a',OUT)
if __name__=='__main__': main()
