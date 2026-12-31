/**
 * Anwesha 2027 hero: a small WebGL2 scene that brings the festival collage to life.
 * No dependencies. The film ribbon, dancer and bird are separate layers that move over a
 * clean background (made by make_layers.py), so nothing painted ever shows behind them.
 *
 * What it does
 *  1. Living ink   - the monochrome/colour border is a moving, halftone-printed edge.
 *  2. Painting     - the pointer (or finger) paints colour that bleeds, then dries.
 *  3. Origami bird - a cutout folded in 3D, flies and paints.
 *  4. Moving art   - vinyl spins, stage beams sweep, crowd jumps, masks nod, etc.
 *     The film strip runs along its curve, and the dancer is a rigged cutout who performs
 *     an eight-count routine with a ribbon spiralling round her.
 *  5. Bursts       - a camera flash or a click floods colour outward with paper confetti.
 *
 * Every coordinate below is in "art units": the collage is 1900 units wide, origin top-left.
 * If the collage artwork is ever re-composed, only the ART block needs new numbers.
 */

const AW = 1900
// How far the artwork file sits below the coordinates in ART. Raise it to push every moving part down.
const ART_SHIFT_Y = 5

// Phones: box of the colour beam in CSS pixels from the hero's edges. Its point has to land on the
// camera lens, so this matches .collageColorMask and .cameraWrap in the phone media query.
const PHONE_BEAM = { left: 87, top: 20, bottom: 180 }

const ART = {
    // Hero-box space (fractions of a 1900 x 816 hero): the Figma colour wipe.
    wipeTop: [[318, 640], [345, 606], [385, 578], [440, 545], [500, 533], [560, 531], [620, 532], [680, 522], [740, 505], [800, 478], [860, 448], [920, 412], [980, 365], [1040, 310], [1100, 262], [1170, 226], [1250, 197], [1340, 170], [1440, 141], [1540, 118], [1640, 95], [1740, 70], [1820, 44], [1910, 8]],
    wipeBottom: [[1910, 728], [1840, 712], [1760, 698], [1660, 682], [1560, 670], [1470, 663], [1380, 661], [1280, 667], [1180, 664], [1110, 662], [1040, 676], [960, 692], [860, 702], [740, 704], [640, 700], [540, 700], [450, 706], [400, 722], [340, 750], [318, 700]],

    // Depth, back to front: [grey level 0-255, polygon]. Drives the pointer parallax.
    depth: [
        [70, [[690, 400], [760, 230], [900, 100], [1090, 72], [1270, 130], [1375, 330], [1300, 400]]],
        [100, [[0, 330], [90, 295], [200, 380], [560, 460], [800, 350], [960, 318], [1100, 370], [1280, 440], [1420, 440], [1700, 380], [1900, 400], [1900, 1100], [0, 1100]]],
        [175, [[500, 460], [560, 330], [540, 190], [560, 85], [690, 85], [790, 210], [780, 340], [690, 410]]],
        [205, [[160, 250], [215, 110], [370, 44], [500, 70], [545, 160], [525, 300], [505, 350], [460, 380], [460, 440], [540, 480], [420, 520], [260, 440], [190, 370]]],
        [255, [[330, 110], [440, 90], [530, 170], [530, 290], [470, 350], [350, 290]]],
        [130, [[540, 430], [835, 385], [1088, 430], [1088, 660], [540, 660]]],
        [150, [[1115, 686], [1130, 610], [1200, 535], [1283, 516], [1370, 540], [1440, 620], [1452, 686]]],
        [185, [[50, 545], [220, 445], [440, 540], [440, 800], [50, 800]]],
        [215, [[0, 720], [440, 720], [555, 650], [680, 710], [1000, 700], [1117, 642], [1260, 706], [1386, 664], [1565, 590], [1665, 640], [1900, 690], [1900, 1100], [0, 1100]]],
    ],
    vinyl: { c: [1283, 686], r: 169, clip: [[1100, 500], [1460, 500], [1460, 640], [1386, 662], [1386, 740], [1354, 742], [1346, 699], [1250, 699], [1117, 640], [1100, 640]] },
    // Film strip edges, top and bottom, paired along the slant of the frame dividers.
    film: {
        top: [[1395, 480], [1440, 455], [1480, 433], [1517, 412], [1552, 391], [1585, 366], [1625, 334], [1663, 309], [1703, 288], [1743, 273], [1800, 261], [1855, 258], [1905, 264], [1945, 272]],
        bottom: [[1425, 546], [1466, 538], [1505, 523], [1543, 505], [1575, 487], [1606, 463], [1650, 438], [1694, 413], [1730, 398], [1768, 386], [1820, 377], [1874, 377], [1925, 385], [1965, 395]],
        // The pink hill the ribbon comes out from behind. Move these points if the overlap is off.
        hill: [[1356, 456], [1376, 452], [1395, 449], [1420, 447], [1445, 448], [1471, 452], [1494, 459], [1517, 469], [1537, 483], [1521, 499], [1501, 512], [1478, 523], [1450, 533], [1420, 539], [1397, 541], [1356, 536]],
        frame: 96, // one picture
        speed: 62, // art units per second
    },
    dancer: {
        box: [1624, 388, 270, 276],
        axis: 1770,
        roof: [1662, 643, 0.107], // she stands behind this tent edge: x, y, slope
        hand: [1807, 404],
        // Eight counts. Degrees: armL, elbowL, armR, elbowR, head, torso, leg, knee, lean; then sink (units).
        moves: [
            [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            [58, 14, 42, 16, 12, 7, -24, -8, 2, 9],
            [-34, -14, -26, -12, -9, -11, 15, 6, -4, 0],
            [-16, -30, 62, 24, 6, 5, -46, -22, 2, 15],
            [74, 38, -14, -22, 4, 0, -34, -78, 0, 0],
            [74, 38, -14, -22, 4, 0, -34, -78, 0, 0],
            [14, 6, 22, 10, -8, -8, 19, 8, -3, 0],
            [36, -18, 4, -14, 10, 6, -12, -14, 3, 8],
        ],
        spin: [3.55, 5.45], // counts during which she pirouettes, two turns
    },
    stage: [[572, 452], [835, 432], [1058, 452], [1058, 700], [572, 700]],
    // The thread that runs from the lily, through the diamond, to the bird.
    wire: [[690, 125], [760, 92], [830, 65], [895, 47], [950, 43], [1000, 45], [1060, 60], [1110, 82], [1160, 118], [1210, 165], [1260, 195], [1310, 213], [1370, 222], [1440, 217], [1500, 193], [1560, 163]],

    bird: {
        box: [1484, 24, 336, 200],
        centre: [1640, 155],
        verts: [[1496, 130], [1518, 95], [1532, 120], [1565, 112], [1626, 134], [1594, 212.5], [1611, 171], [1635, 123.5], [1661, 137], [1651, 134], [1732.5, 36], [1697, 157], [1621, 175.5], [1804, 128], [1679, 194.5], [1702, 183], [1710, 206],
            // The body under the wing, seen only when the wing lifts.
            [1621, 175.5], [1661, 137], [1697, 157], [1702, 183], [1679, 194.5]],
        // Those five take their colour from a plain orange-red patch of the bird.
        bodyFrom: 17,
        bodyColour: [[1630, 196], [1640, 193], [1650, 191], [1662, 194], [1652, 197]],
        tris: [[17, 18, 19], [17, 19, 21], [19, 20, 21], [8, 11, 12], [9, 10, 8], [10, 11, 8], [12, 14, 5], [14, 15, 16], [4, 7, 6], [7, 8, 12], [7, 12, 6], [6, 12, 5], [0, 1, 2], [1, 3, 2], [3, 4, 2], [2, 4, 6], [2, 6, 5], [12, 13, 14]],
        // Fold lines: which vertices swing around which edge, and how far.
        folds: [
            { verts: [0, 1, 2, 3], a: 4, b: 5, k: 1 },
            { verts: [13], a: 12, b: 14, k: -1.05 },
            { verts: [10], a: 9, b: 11, k: 0.35 },
        ],
        // Flight path in fractions of the hero box, between two visits to the perch.
        path: [[0.71, 0.33], [0.55, 0.16], [0.42, 0.1], [0.3, 0.3], [0.17, 0.52], [0.07, 0.34], [0.15, 0.13], [0.34, 0.17], [0.52, 0.36], [0.68, 0.42], [0.8, 0.3]],
    },
}

const QUAD_VS = `#version 300 es
void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.03+7.1)*.29+vn(p*4.1+3.7)*.16;}`

// Ink simulation: r = wetness, gb = velocity. Runs at about 1/6 resolution.
const INK_FS = `#version 300 es
precision highp float;
uniform sampler2D uPrev;uniform vec2 uSize,uRes;uniform float uDt,uT;
uniform vec4 uSeg[6];uniform vec4 uSegP[6];uniform int uN;out vec4 o;
${NOISE}
void main(){
 vec2 uv=gl_FragCoord.xy/uSize,t=1./uSize,asp=vec2(uRes.x/uRes.y,1.);
 vec2 vel=texture(uPrev,uv).gb;
 vec2 q=uv*asp*5.;float e=.15,n0=vn(q+uT*.15);
 vec2 curl=vec2(vn(q+vec2(0,e)+uT*.15)-n0,n0-vn(q+vec2(e,0)+uT*.15))/e;
 vec2 c=uv-(vel+curl*.022)*uDt/asp;
 vec4 s=texture(uPrev,c)*.6+(texture(uPrev,c+vec2(t.x,0))+texture(uPrev,c-vec2(t.x,0))+texture(uPrev,c+vec2(0,t.y))+texture(uPrev,c-vec2(0,t.y)))*.1;
 s.r=max(0.,s.r*exp(-uDt*.3)-uDt*.05);s.gb*=exp(-uDt*1.7);
 vec2 p=uv*uRes;
 for(int i=0;i<uN;i++){
  vec2 a=uSeg[i].xy,b=uSeg[i].zw,d=b-a;float h=clamp(dot(p-a,d)/max(dot(d,d),1e-3),0.,1.);
  float r=length(p-a-d*h)/uSegP[i].x,g=exp(-r*r);
  s.r=max(s.r,g*uSegP[i].y);s.gb+=uSegP[i].zw*g*.5;
 }
 s.gb=clamp(s.gb,-1.5,1.5);o=vec4(s.rgb,1.);
}`

const MAIN_FS = `#version 300 es
precision highp float;
uniform sampler2D uColor,uBase,uRegion,uWipe,uInk,uActors;
uniform vec2 uRes,uPtr,uOff;uniform vec3 uSpark;
uniform float uW,uT,uDpr,uImgH,uBaseA,uSettle,uScroll,uEnergy,uBeat;
uniform vec4 uBurst[4];uniform vec2 uBurstP[4];uniform vec3 uFlash;
out vec4 o;
${NOISE}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec2 q,vec2 c,vec2 r){return 1.-smoothstep(.55,1.,length((q-c)/r));}
vec2 spin(vec2 q,vec2 c,float r,float a){float w=ell(q,c,vec2(r));return mix(q,c+rot(a)*(q-c),w);}
vec3 hue(vec3 c,float a){const vec3 k=vec3(.57735);float s=sin(a),d=cos(a);return c*d+cross(k,c)*s+k*dot(k,c)*(1.-d);}
float beam(vec2 q,vec2 l,float a,float w){vec2 d=q-l;float y=dot(d,vec2(sin(a),cos(a))),x=abs(dot(d,vec2(cos(a),-sin(a))));
 return step(0.,y)*smoothstep(1.,.35,x/(5.+y*w))*exp(-y*.0052);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y),uv=px/uRes;
 vec2 q=(px-uOff)/uW*${AW}.;
 vec2 rs=vec2(${AW}.,1069.);

 // Depth parallax: near things slide more than far things.
 float dep=texture(uRegion,q/rs).r;
 vec2 look=uPtr+vec2(sin(uT*.23),cos(uT*.31))*.12;
 q+=look*(dep-.28)*vec2(-34.,-20.);

 // Shock ring from each burst bends the artwork as it passes.
 float n=fbm(q*.0125+vec2(uT*.05,-uT*.035));
 float flood=0.;
 for(int i=0;i<4;i++){
  float age=uBurst[i].z;if(age<0.)continue;
  vec2 d=px-uBurst[i].xy;float l=length(d),R=uBurst[i].w*(1.-exp(-age*1.7));
  float ring=exp(-pow((l-R)/(46.*uDpr),2.))*exp(-age*1.5);
  q-=d/max(l,1.)*ring*26.;
  float f=clamp(.5+(R-l+(n-.5)*R*.55)/(120.*uDpr),0.,1.);
  float dry=smoothstep(uBurstP[i].x,uBurstP[i].x+uBurstP[i].y,age);
  flood=max(flood,f*(1.-dry*.55)-dry*(1.02-n)*.95);
 }

 // --- things inside the picture move ---------------------------------------
 float bt=uBeat;
 {float up=clamp((455.-q.y)/370.,0.,1.);float w=ell(q,vec2(668.,265.),vec2(150.,215.));
  q.x-=w*up*(sin(uT*.9)*13.+sin(uT*1.7+q.y*.02)*3.);}
 q=spin(q,vec2(213.,552.),78.,sin(uT*1.1)*.11);
 q=spin(q,vec2(284.,612.),62.,sin(uT*1.1+2.2)*.13);
 q=spin(q,vec2(684.,628.),58.,sin(bt*3.14159)*.10);
 {float w=ell(q,vec2(840.,590.),vec2(62.,70.));q.x-=w*sin(bt*1.5708)*7.*clamp((640.-q.y)/90.,0.,1.);}
 {float w=smoothstep(622.,648.,q.y)*(1.-smoothstep(690.,712.,q.y))*smoothstep(585.,600.,q.x)*(1.-smoothstep(1050.,1090.,q.x));
  float hop=abs(sin(bt*3.14159+vn(vec2(q.x*.045,2.))*5.));q.y+=w*hop*(7.+uEnergy*8.);}
//  {vec2 c=vec2(1464.,207.);float w=ell(q,c,vec2(62.));float s=1.+.28*sin(uT*2.1);q=mix(q,c+(q-c)*vec2(s,2.-s),w);}
//  {vec2 c=vec2(895.,47.);float w=ell(q,c,vec2(24.));q=mix(q,c+rot(.5*sin(uT*1.3))*(q-c),w);}

 vec4 reg=texture(uRegion,q/rs);
 vec2 st=vec2(q.x/${AW}.,(q.y+${ART_SHIFT_Y}.)/uImgH);
 vec2 vc=vec2(${ART.vinyl.c[0]}.,${ART.vinyl.c[1]}.),vd=q-vc;float vr=length(vd);
 // Only the grooves turn; the round label would look the same.
 float vin=smoothstep(.4,.6,reg.g)*smoothstep(68.,70.,vr)*(1.-smoothstep(${ART.vinyl.r - 4}.,${ART.vinyl.r - 2}.,vr));
 vec3 c=texture(uColor,st).rgb,g=texture(uBase,st).rgb;
 // The record: only its upper half is drawn in the art, so that half is folded round the disc.
 {float a=mod(atan(-vd.y,vd.x)+uT*(1.15+uEnergy*2.),3.14159);float a0=max(.28,asin(min(25./vr,.95)));a=a0+a*(1.-2.*a0/3.14159);
  vec2 vs=vc+vec2(cos(a),-sin(a))*vr;vs=vec2(vs.x/${AW}.,(vs.y+${ART_SHIFT_Y}.)/uImgH);
  c=mix(c,textureLod(uColor,vs,0.).rgb,vin);g=mix(g,textureLod(uBase,vs,0.).rgb,vin);}
 // Film strip, dancer and her ribbon are drawn as a separate layer that follows the same bends.
 {vec2 a=(q/1900.*uW+uOff)/uRes;vec4 act=texture(uActors,vec2(a.x,1.-a.y))*(1.-smoothstep(.35,.65,reg.b));
  c=c*(1.-act.a)+act.rgb;g=g*(1.-act.a)+vec3(dot(act.rgb,vec3(.3,.59,.11)));}
 // String lights twinkle.
 float lum=dot(c,vec3(.3,.59,.11));
 float warm=smoothstep(.62,.85,lum)*smoothstep(.22,.42,c.r-c.b)*smoothstep(640.,650.,q.y)*(1.-smoothstep(690.,720.,q.y))*smoothstep(1390.,1410.,q.x);
 c*=1.+warm*.6*sin(uT*3.+vn(q*.06)*14.);

 // Stage beams.
 vec3 lt=vec3(0.);float sw=.42+uEnergy*.25;
 lt+=beam(q,vec2(622.,468.), .45+sw*sin(uT*.9),.17)*vec3(1.,.35,.15);
 lt+=beam(q,vec2(720.,458.), .25+sw*sin(uT*1.1+1.),.15)*vec3(.1,.8,1.);
 lt+=beam(q,vec2(776.,457.), .05+sw*sin(uT*.8+2.),.15)*vec3(1.,.25,.9);
 lt+=beam(q,vec2(905.,457.),-.10+sw*sin(uT*1.2+.5),.15)*vec3(.2,1.,.55);
 lt+=beam(q,vec2(1000.,464.),-.45+sw*sin(uT*.95+3.),.17)*vec3(1.,.7,.1);
 lt*=reg.a*(.42+.3*uEnergy+.18*pow(1.-fract(bt),3.));

 // --- where is it in colour? -------------------------------------------------
 vec2 flow=vec2(vn(q*.006+uT*.12),vn(q*.006+9.-uT*.1))-.5;
 float wipe=texture(uWipe,uv+flow*vec2(.022,.05)).r;
 float ink=texture(uInk,uv).r;
 float f=max(wipe*uSettle,flood);
 f=max(f,smoothstep(.0,.62,ink)*.86);
 f+=(n-.5)*.34*smoothstep(0.,.3,f)*(1.-smoothstep(.7,1.,f));
 // Print the edge as halftone dots, like the dot screens already in the collage.
 float cell=7.5*uDpr;vec2 hp=rot(.6)*px/cell;float dd=length(fract(hp)-.5);
 float aa=.9/cell;
 float dots=1.-smoothstep(-aa,aa,dd-.72*smoothstep(.12,.52,f));
 float fw=max(fwidth(f),.004);
 float k=max(smoothstep(.5-fw,.5+fw,f),dots*step(.12,f));

 float grain=vn(px*.7+fract(uT)*60.)-.5;
 vec3 mono=g*uBaseA+lt*vec3(.10)*uSettle;
 vec3 col=c+lt*(1.-c*.55);
 vec3 r=mix(mono,col,clamp(k,0.,1.));
 // Hot gilded rim, brightest while the ink is fresh.
 float rim=exp(-pow((f-.5)/.055,2.));
 r+=vec3(1.,.72,.3)*rim*(.10+.75*smoothstep(.25,.9,ink)*(1.-wipe)+.07*step(.05,flood)*(1.-wipe));
 // Wet paint catches light.
 vec2 e=2./vec2(textureSize(uInk,0));vec2 gr=vec2(texture(uInk,uv+vec2(e.x,0)).r-texture(uInk,uv-vec2(e.x,0)).r,texture(uInk,uv+vec2(0,e.y)).r-texture(uInk,uv-vec2(0,e.y)).r);
 r+=k*clamp(dot(gr,vec2(-.7,-.7))*.3,-.07,.16);
 // Spark running along the thread.
 {vec2 d=(px-uSpark.xy)/uDpr;float l=length(d);
  r+=uSpark.z*(vec3(1.,.86,.55)*exp(-l*.16)+vec3(1.,.6,.2)*exp(-l*.035)*.45+vec3(1.)*exp(-abs(d.x)*.09-abs(d.y)*1.2)*.7+vec3(1.)*exp(-abs(d.y)*.09-abs(d.x)*1.2)*.7);}
 r+=grain*.022;
 float fl=uFlash.z*(.35+.9*exp(-length(px-uFlash.xy)/(uRes.x*.32)));
 r=mix(r,vec3(1.,.97,.9),clamp(fl,0.,.92));

 // Scrolling away un-prints the picture from the bottom up.
 float out1=smoothstep(0.,1.,(uv.y+(n-.5)*.22-(1.18-uScroll*1.35))/.3);
 float keep=step(.001,uScroll)*out1;
 float hole=step(.001,keep)*smoothstep(-aa,aa,.78*keep-dd);
 o=vec4(r*(1.-hole),1.-hole);
}`

const BIRD_VS = `#version 300 es
in vec2 aP;in vec2 aUv;in float aS;uniform vec2 uRes,uShift;out vec2 vUv;out float vS;
void main(){vUv=aUv;vS=aS;vec2 p=(aP+uShift)/uRes*2.-1.;gl_Position=vec4(p.x,-p.y,0.,1.);}`
const BIRD_FS = `#version 300 es
precision highp float;in vec2 vUv;in float vS;uniform sampler2D uTex;uniform float uShadow;out vec4 o;
void main(){if(uShadow>0.){o=vec4(0.,0.,0.,uShadow);return;}o=vec4(texture(uTex,vUv).rgb*vS,1.);}`

const ACT_VS = `#version 300 es
in vec2 aP;in vec3 aD;uniform vec2 uRes,uOff;uniform float uW;out vec3 vD;out vec2 vQ;
void main(){vD=aD;vQ=(aP-uOff)/uW*1900.;vec2 p=aP/uRes*2.-1.;gl_Position=vec4(p.x,-p.y,0.,1.);}`
// vD: distance along the film, position across it (-1..1), light.
const FILM_FS = `#version 300 es
precision highp float;in vec3 vD;in vec2 vQ;uniform float uRun,uFrame;out vec4 o;
${NOISE}
float box(float x,float h,float e){return 1.-smoothstep(h-e,h+e,abs(x));}
void main(){
 float s=vD.x+uRun,t=vD.y,es=fwidth(vD.x),et=fwidth(t);
 vec3 c=mix(vec3(.075,.06,.19),vec3(.13,.10,.27),vn(vQ*.5));
 float n=floor(s/uFrame),f=(fract(s/uFrame)-.5)*uFrame;int i=int(mod(n,5.));
 vec3 p=i==0?vec3(1.,.60,.06):i==1?vec3(.95,.07,.50):i==2?vec3(.07,.42,.80):i==3?vec3(1.,.74,.08):vec3(.05,.76,.64);
 p*=.90+.2*vn(vQ*.35)+.12*(t*-.6+f/uFrame);
 c=mix(c,p,box(f,uFrame*.5-4.5,es)*box(t,.60,et));
 float pitch=uFrame/4.,h=(fract(s/pitch)-.5)*pitch;
 c=mix(c,vec3(.98,.89,.79),box(h,7.2,es)*box(abs(t)-.80,.088,et));
 c*=vD.z;
 float a=box(t,1.-et,et);o=vec4(clamp(c,0.,1.)*a,a);
}`
const DANCE_FS = `#version 300 es
precision highp float;in vec3 vD;in vec2 vQ;uniform sampler2D uTex;uniform vec3 uRoof;out vec4 o;
void main(){vec4 c=texture(uTex,vD.xy);float r=uRoof.y+(vQ.x-uRoof.x)*uRoof.z;
 float a=c.a*(1.-smoothstep(r-.7,r+.7,vQ.y));o=vec4(c.rgb*a,a);}`
// vD: across (-1..1), half width in pixels, light.
const RIBBON_FS = `#version 300 es
precision highp float;in vec3 vD;in vec2 vQ;out vec4 o;
void main(){float a=clamp((1.-abs(vD.x))*vD.y,0.,1.);
 vec3 c=mix(vec3(.78,.20,.05),vec3(1.,.42,.04),vD.z)+vec3(.16,.14,.06)*smoothstep(.1,-.9,vD.x)*vD.z;o=vec4(c*a,a);}`

const CHIP_VS = `#version 300 es
in vec4 aR;uniform vec2 uRes,uO;uniform float uAge,uDpr,uPow;out vec3 vC;out vec2 vK;
void main(){
 float a=aR.x*6.2832,sp=(.25+.75*aR.y)*uPow,t=max(uAge-.04*aR.z,0.);
 vec2 p=uO+vec2(cos(a),sin(a)*.8-.35)*sp*(1.-exp(-t*2.2));
 p.y+=(28.+60.*aR.w)*uDpr*t*t*.55;p.x+=sin(t*(2.+3.*aR.z)+aR.w*20.)*16.*uDpr*min(t,1.);
 float life=1.-smoothstep(1.6+aR.y,2.6+aR.y,t);
 gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);
 gl_PointSize=(7.+11.*aR.w)*uDpr*life*step(.0001,uAge);
 int i=int(aR.z*5.99);
 vC=i==0?vec3(1.,.64,.1):i==1?vec3(.94,.05,.5):i==2?vec3(.05,.72,.8):i==3?vec3(1.,.27,.1):i==4?vec3(.42,.12,.6):vec3(1.,.86,.66);
 vK=vec2(t*(2.+5.*aR.y)+a,cos(t*(4.+6.*aR.w)+a*3.));
}`
const CHIP_FS = `#version 300 es
precision highp float;in vec3 vC;in vec2 vK;out vec4 o;
void main(){vec2 p=gl_PointCoord-.5;float c=cos(vK.x),s=sin(vK.x);p=mat2(c,-s,s,c)*p;p.x/=max(abs(vK.y),.12);
 if(abs(p.x)>.33||abs(p.y)>.22)discard;o=vec4(vC*(.72+.28*vK.y),1.);}`

/* ---------- helpers ---------- */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error(`Hero image failed to load: ${src}`))
        img.src = src
    })
}

function makeCanvas(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
}

function boxBlur(src, w, h, r, passes = 3) {
    let a = Float32Array.from(src)
    let b = new Float32Array(a.length)
    const run = (from, to, n, lines, step, stride) => {
        for (let l = 0; l < lines; l++) {
            const o = l * stride
            let sum = 0
            for (let i = -r; i <= r; i++) sum += from[o + clamp(i, 0, n - 1) * step]
            for (let i = 0; i < n; i++) {
                to[o + i * step] = sum / (2 * r + 1)
                sum += from[o + Math.min(n - 1, i + r + 1) * step] - from[o + Math.max(0, i - r) * step]
            }
        }
    }
    for (let p = 0; p < passes; p++) {
        run(a, b, w, h, 1, w)
        run(b, a, h, w, w, 1)
    }
    return a
}

// Rasterise polygons to one 8-bit channel, softened by `blur` pixels.
function rasterise(w, h, sx, sy, shapes, blur) {
    const g = makeCanvas(w, h).getContext('2d', { willReadFrequently: true })
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    for (const [level, pts] of shapes) {
        g.fillStyle = `rgb(${level},${level},${level})`
        g.beginPath()
        pts.forEach(([x, y]) => g.lineTo(x * sx, y * sy))
        g.fill()
    }
    const d = g.getImageData(0, 0, w, h).data
    const one = new Float32Array(w * h)
    for (let i = 0; i < one.length; i++) one[i] = d[i * 4]
    return blur ? boxBlur(one, w, h, blur) : one
}

function catmull(pts, u) {
    const n = pts.length - 1
    const f = clamp(u, 0, 0.99999) * n
    const i = f | 0
    const t = f - i
    const P = (k) => pts[clamp(k, 0, n)]
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]
    return [0, 1].map(
        (j) =>
            0.5 *
            (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
    )
}

/* ---------- scene ---------- */

/**
 * @param {HTMLCanvasElement} canvas  sized by CSS to cover the hero
 * @param {{ colorSrc: string, baseSrc: string, birdSrc: string, dancerSrc: string }} opts
 *        clean colour and grey backgrounds, plus the two transparent cutouts
 * @returns {Promise<object|null>} scene API, or null when WebGL2 is unavailable
 */
export async function createHeroScene(canvas, { colorSrc, baseSrc, birdSrc, dancerSrc }) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true, powerPreference: 'high-performance' })
    if (!gl) return null
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null

    const [colorImg, baseImg, birdImg, dancerImg] = await Promise.all([colorSrc, baseSrc, birdSrc, dancerSrc].map(loadImage))

    const program = (vs, fs) => {
        const p = gl.createProgram()
        for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
            const s = gl.createShader(type)
            gl.shaderSource(s, src)
            gl.compileShader(s)
            gl.attachShader(p, s)
            gl.deleteShader(s)
        }
        gl.linkProgram(p)
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            const logs = gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n')
            throw new Error(`Hero shader failed: ${gl.getProgramInfoLog(p)}\n${logs}`)
        }
        const cache = {}
        return { p, u: (name) => (name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(p, name))) }
    }
    const texture = (source, { mip = false, wrap = gl.CLAMP_TO_EDGE } = {}) => {
        const t = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, t)
        if (source.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, source.w, source.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, source.data)
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
        if (mip) gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
        return t
    }

    const inkP = program(QUAD_VS, INK_FS)
    const mainP = program(QUAD_VS, MAIN_FS)
    const birdP = program(BIRD_VS, BIRD_FS)
    const chipP = program(CHIP_VS, CHIP_FS)

    const filmP = program(ACT_VS, FILM_FS)
    const danceP = program(ACT_VS, DANCE_FS)
    const ribbonP = program(ACT_VS, RIBBON_FS)

    const colorT = texture(colorImg, { mip: true, wrap: gl.MIRRORED_REPEAT })
    const baseT = texture(baseImg, { mip: true, wrap: gl.MIRRORED_REPEAT })
    const birdT = texture(birdImg, { mip: true })
    const dancerT = texture(dancerImg, { mip: true })
    const imgAspect = colorImg.naturalHeight / colorImg.naturalWidth

    // Region map: r depth, g vinyl, b hill in front of the film, a stage.
    const RW = 760
    const RH = 428
    const k = RW / AW
    const channels = [
        rasterise(RW, RH, k, k, ART.depth, 14),
        rasterise(RW, RH, k, k, [[255, ART.vinyl.clip]], 1),
        rasterise(RW, RH, k, k, [[255, ART.film.hill]], 1),
        rasterise(RW, RH, k, k, [[255, ART.stage]], 5),
    ]
    const regionData = new Uint8Array(RW * RH * 4)
    channels.forEach((ch, c) => ch.forEach((v, i) => (regionData[i * 4 + c] = v)))
    const regionT = texture({ data: regionData, w: RW, h: RH })

    // Colour wipe in hero space; phones move it so it still starts at the camera lens.
    let wipeT = null
    let wipeKey = null
    const buildWipe = (heroW, heroH) => {
        const phone = window.matchMedia('(max-width: 559px)').matches
        const key = phone ? `${heroW}x${heroH}` : 'wide'
        if (wipeKey === key) return
        wipeKey = key
        const W = 512
        const H = 256
        const from = { x: 0.1319, y: 0.0202, w: 0.8681, h: 0.9083 }
        const b = PHONE_BEAM
        const to = phone ? { x: b.left / heroW, y: b.top / heroH, w: 1 - b.left / heroW, h: 1 - (b.top + b.bottom) / heroH } : from
        const pts = [...ART.wipeTop, ...ART.wipeBottom].map(([x, y]) => [
            (x / 1900 - from.x) * (to.w / from.w) + to.x,
            (y / 816 - from.y) * (to.h / from.h) + to.y,
        ])
        const ch = rasterise(W, H, W, H, [[255, pts]], 4)
        const data = new Uint8Array(W * H * 4)
        ch.forEach((v, i) => (data[i * 4] = v))
        if (wipeT) gl.deleteTexture(wipeT)
        wipeT = texture({ data, w: W, h: H })
    }

    const quadVao = gl.createVertexArray()

    const nTri = ART.bird.tris.length
    const birdData = new Float32Array(nTri * 3 * 5)
    const birdVao = gl.createVertexArray()
    const birdBuf = gl.createBuffer()
    gl.bindVertexArray(birdVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, birdBuf)
    gl.bufferData(gl.ARRAY_BUFFER, birdData, gl.DYNAMIC_DRAW)
    for (const [name, size, off] of [['aP', 2, 0], ['aUv', 2, 8], ['aS', 1, 16]]) {
        const l = gl.getAttribLocation(birdP.p, name)
        gl.enableVertexAttribArray(l)
        gl.vertexAttribPointer(l, size, gl.FLOAT, false, 20, off)
    }

    // Film, dancer and ribbon meshes: x, y in pixels, then three values for the shader.
    const actorMesh = (prog, floats, indices) => {
        const vao = gl.createVertexArray()
        const buf = gl.createBuffer()
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        const data = new Float32Array(floats)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
        for (const [name, size, off] of [['aP', 2, 0], ['aD', 3, 8]]) {
            const l = gl.getAttribLocation(prog.p, name)
            gl.enableVertexAttribArray(l)
            gl.vertexAttribPointer(l, size, gl.FLOAT, false, 20, off)
        }
        let ibo = null
        if (indices) {
            ibo = gl.createBuffer()
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)
        }
        gl.bindVertexArray(null)
        return { vao, buf, ibo, data, count: indices ? indices.length : 0 }
    }
    const FILM_N = 110
    const filmMesh = actorMesh(filmP, (FILM_N + 1) * 10)
    const filmRest = Array.from({ length: FILM_N + 1 }, (_, i) => [catmull(ART.film.top, i / FILM_N), catmull(ART.film.bottom, i / FILM_N)])
    const filmDist = [0]
    for (let i = 1; i <= FILM_N; i++) {
        const mid = (c) => [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2]
        const [a, b] = [mid(filmRest[i - 1]), mid(filmRest[i])]
        filmDist.push(filmDist[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
    }

    const DX = 50
    const DY = 54
    const danceIdx = []
    const danceRest = []
    {
        const [bx, by, bw, bh] = [ART.dancer.box[0], ART.dancer.box[1], 206, ART.dancer.box[3]]
        for (let y = 0; y <= DY; y++) for (let x = 0; x <= DX; x++) danceRest.push([bx + (bw * x) / DX, by + (bh * y) / DY])
        for (let y = 0; y < DY; y++)
            for (let x = 0; x < DX; x++) {
                const a = y * (DX + 1) + x
                danceIdx.push(a, a + 1, a + DX + 1, a + 1, a + DX + 2, a + DX + 1)
            }
    }
    const danceMesh = actorMesh(danceP, danceRest.length * 5, danceIdx)

    const RIB_N = 90
    const ribbonMesh = actorMesh(ribbonP, RIB_N * 6 * 5)

    const N_CHIPS = 150
    const chipVao = gl.createVertexArray()
    const chipBuf = gl.createBuffer()
    gl.bindVertexArray(chipVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, chipBuf)
    gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: N_CHIPS * 4 }, Math.random), gl.STATIC_DRAW)
    const aR = gl.getAttribLocation(chipP.p, 'aR')
    gl.enableVertexAttribArray(aR)
    gl.vertexAttribPointer(aR, 4, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)

    /* ----- size ----- */
    let quality = 1
    let W = 0
    let H = 0
    let dpr = 1
    let art = { x: 0, y: 0, w: 1 }
    let ink = null
    let actors = null

    const freeInk = () => {
        ink?.forEach((b) => {
            gl.deleteFramebuffer(b.f)
            gl.deleteTexture(b.t)
        })
        ink = null
        if (actors) {
            gl.deleteFramebuffer(actors.f)
            gl.deleteTexture(actors.t)
            actors = null
        }
    }
    const resize = () => {
        const cw = canvas.clientWidth
        const ch = canvas.clientHeight
        if (!cw || !ch) return
        dpr = Math.min(window.devicePixelRatio || 1, 1.5) * quality
        const w = Math.round(cw * dpr)
        const h = Math.round(ch * dpr)
        if (w === W && h === H) return
        W = canvas.width = w
        H = canvas.height = h
        const mobile = cw <= 768
        buildWipe(cw, ch)
        // Same maths as object-fit: cover with object-position: center top (42% top on phones).
        const aw = Math.max(W, H / imgAspect)
        art = { x: (W - aw) * (mobile ? 0.42 : 0.5), y: (ART_SHIFT_Y / AW) * aw, w: aw }
        freeInk()
        const iw = Math.max(64, Math.round(cw / 5))
        const ih = Math.max(48, Math.round(ch / 5))
        ink = [0, 1].map(() => {
            const t = gl.createTexture()
            gl.bindTexture(gl.TEXTURE_2D, t)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, iw, ih, 0, gl.RGBA, gl.HALF_FLOAT, null)
            for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
                gl.texParameteri(gl.TEXTURE_2D, a, b)
            const f = gl.createFramebuffer()
            gl.bindFramebuffer(gl.FRAMEBUFFER, f)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            return { t, f, w: iw, h: ih }
        })
        const at = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, at)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
            gl.texParameteri(gl.TEXTURE_2D, a, b)
        const af = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, af)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, at, 0)
        actors = { t: at, f: af }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    const toScreen = ([x, y]) => [art.x + (x / AW) * art.w, art.y + (y / AW) * art.w]

    /* ----- state ----- */
    let time = 0
    let beat = 0
    let lost = false
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, px: null, py: null, lx: null, ly: null }
    const bursts = Array.from({ length: 4 }, () => ({ x: 0, y: 0, age: -1, r: 0, hold: 0, dry: 1 }))
    let nextBurst = 0
    const chips = { x: 0, y: 0, age: 0, pow: 0, on: false }
    const flash = { x: 0, y: 0, v: 0 }
    const intro = { on: false, t: 0, base: 0.2, settle: 0 }
    const spark = { u: -1, wait: 9, last: null }
    const bird = { u: -1, dur: 10.5, wait: 14, flap: 0, yaw: 0, last: null, x: 0, y: 0, route: null }
    let scroll = 0
    let energy = 0
    let energyTo = 0

    const addBurst = (x, y, r, hold, dry, chipPow) => {
        Object.assign(bursts[nextBurst], { x, y, r, hold, dry, age: 0 })
        nextBurst = (nextBurst + 1) % bursts.length
        Object.assign(chips, { x, y, age: 0, pow: chipPow, on: true })
    }
    // Phones crop into the art, so the bird shrinks a little once it leaves the paper.
    const flightScale = () => (art.w / W > 1.5 ? 0.72 : 1.12)
    const launchBird = () => {
        if (bird.u >= 0) return false
        bird.u = 0
        const perch = toScreen(ART.bird.centre)
        const mid = ART.bird.path.map(([x, y]) => [
            (x + (Math.random() - 0.5) * 0.05) * W,
            // Keep the raised tail inside the frame.
            Math.max((y + (Math.random() - 0.5) * 0.07) * H, (125 * flightScale() * art.w) / AW),
        ])
        bird.route = [perch, ...mid, perch]
        return true
    }

    /* ----- bird geometry ----- */
    const poseBird = (dt) => {
        const B = ART.bird
        let g = 0
        let pos = toScreen(B.centre)
        // Follow the same parallax as the paper behind it while perched.
        const sway = 0.2 - 0.28
        const lookX = ptr.x + Math.sin(time * 0.23) * 0.12
        const lookY = ptr.y + Math.cos(time * 0.31) * 0.12
        pos[0] += (lookX * sway * 34 * art.w) / AW
        pos[1] += (lookY * sway * 20 * art.w) / AW
        let slope = 0
        let dir = -1
        if (bird.u >= 0) {
            bird.u += dt / bird.dur
            const e = (u) => u + Math.sin(u * Math.PI * 2) * -0.055
            if (bird.u >= 1) {
                bird.u = -1
                bird.wait = 11 + Math.random() * 6
            } else {
                g = smooth(0, 0.07, bird.u) * (1 - smooth(0.9, 1, bird.u))
                const a = catmull(bird.route, e(bird.u))
                const b = catmull(bird.route, e(Math.min(1, bird.u + 0.01)))
                const land = smooth(0.94, 1, bird.u)
                pos = [a[0] + (pos[0] - a[0]) * land, a[1] + (pos[1] - a[1]) * land]
                dir = b[0] - a[0] < 0 ? -1 : 1
                slope = Math.atan2(b[1] - a[1], Math.abs(b[0] - a[0]) + 1)
            }
        }
        const yawTo = dir > 0 && bird.u < 0.88 ? Math.PI : 0
        bird.yaw += (yawTo - bird.yaw) * (1 - Math.exp(-dt * 5))
        if (g === 0) bird.yaw *= Math.exp(-dt * 8)
        const glide = 0.35 + 0.65 * smooth(-0.3, 0.5, Math.sin(time * 1.3))
        bird.flap += dt * (g > 0 ? 7 + 4 * glide : 0)
        const fold = g * (0.25 + Math.sin(bird.flap) * (0.35 + 0.6 * glide)) + (1 - g) * 0.07 * Math.sin(time * 1.7)

        const V = B.verts.map(([x, y]) => [x - B.centre[0], y - B.centre[1], 0])
        for (const f of B.folds) {
            const a = V[f.a]
            const b = V[f.b]
            const L = Math.hypot(b[0] - a[0], b[1] - a[1])
            const ux = (b[0] - a[0]) / L
            const uy = (b[1] - a[1]) / L
            for (const i of f.verts) {
                const p = V[i]
                const along = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy
                const across = -(p[0] - a[0]) * uy + (p[1] - a[1]) * ux
                const ang = fold * f.k
                const c = across * Math.cos(ang)
                V[i] = [a[0] + ux * along - uy * c, a[1] + uy * along + ux * c, Math.abs(across) * Math.sin(ang) * Math.sign(f.k)]
            }
        }
        const tilt = 0.75 * g
        const roll = slope * 0.5 * g * (bird.yaw > Math.PI / 2 ? 1 : -1)
        const [cy, sy, ct, st, cr, sr] = [Math.cos(bird.yaw), Math.sin(bird.yaw), Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)]
        const scale = (art.w / AW) * (1 + (flightScale() - 1) * g)
        const P = V.map(([x, y, z]) => {
            let X = x * cy + z * sy
            const Z0 = -x * sy + z * cy
            let Y = y * ct - Z0 * st
            const Z = y * st + Z0 * ct
            ;[X, Y] = [X * cr - Y * sr, X * sr + Y * cr]
            const per = 900 / (900 - Z)
            return [pos[0] + X * per * scale, pos[1] + Y * per * scale, Z * scale]
        })
        const order = B.tris.map((t, i) => ({ t, i, z: t[0] >= B.bodyFrom ? -1e6 : (P[t[0]][2] + P[t[1]][2] + P[t[2]][2]) / 3 }))
        if (g > 0) order.sort((a, b) => a.z - b.z || a.i - b.i)
        let o = 0
        for (const { t } of order) {
            const [a, b, c] = t.map((i) => P[i])
            const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
            const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
            let nx = e1[1] * e2[2] - e1[2] * e2[1]
            let ny = e1[2] * e2[0] - e1[0] * e2[2]
            let nz = e1[0] * e2[1] - e1[1] * e2[0]
            const l = (Math.hypot(nx, ny, nz) || 1) * (nz < 0 ? -1 : 1)
            nx /= l
            ny /= l
            nz /= l
            const shade = 0.6 + 0.4 * nz - 0.38 * ny - 0.16 * nx
            t.forEach((i) => {
                const skin = B.bodyColour[i - B.bodyFrom] || B.verts[i]
                birdData[o++] = P[i][0]
                birdData[o++] = P[i][1]
                birdData[o++] = (skin[0] - B.box[0]) / B.box[2]
                birdData[o++] = (skin[1] - B.box[1]) / B.box[3]
                birdData[o++] = shade
            })
        }
        bird.x = pos[0]
        bird.y = pos[1]
        return g
    }

    /* ----- film strip ----- */
    let filmRun = 0
    const poseFilm = (dt) => {
        filmRun = (filmRun + dt * ART.film.speed * (1 + energy * 1.6)) % (ART.film.frame * 5)
        const d = filmMesh.data
        for (let i = 0; i <= FILM_N; i++) {
            const s = filmDist[i]
            const loose = smooth(110, 280, s)
            const wave = Math.sin(s * 0.019 + time * 2.1) * 7 * loose
            const curl = Math.sin(s * 0.027 + time * 1.5 + 1) * 3 * loose
            const light = 1 + 0.2 * loose * Math.cos(s * 0.019 + time * 2.1)
            for (const j of [0, 1]) {
                const p = filmRest[i][j]
                const [x, y] = toScreen([p[0] + wave * 0.25, p[1] + wave + (j ? curl : -curl)])
                d.set([x, y, s, j ? 1 : -1, light], (i * 2 + j) * 5)
            }
        }
    }

    /* ----- dancer ----- */
    const pose = new Float32Array(10)
    let yaw = 0
    let ribbonTurn = 0
    const turn = (p, cx, cy, a) => {
        if (!a) return
        const c = Math.cos(a)
        const s = Math.sin(a)
        const x = p[0] - cx
        const y = p[1] - cy
        p[0] = cx + x * c - y * s
        p[1] = cy + x * s + y * c
    }
    // Bend one point of the cutout: limbs first, then torso, then the whole body.
    const bend = (x, y) => {
        const p = [x, y]
        const R = (i) => (pose[i] * Math.PI) / 180
        const above = 1 - smooth(470, 486, y)
        const armR = above * smooth(-3, 5, x - (1770 + (470 - y) * 0.22))
        const armL = (1 - smooth(1734, 1752, x)) * smooth(474, 479, y) * (1 - smooth(510, 518, y))
        const head = above * (1 - armR) * (1 - armL)
        const leg = (1 - smooth(1698, 1748, x)) * smooth(536, 550, y)
        if (armR) {
            turn(p, 1793, 437, R(3) * armR * (1 - smooth(429, 445, y)))
            turn(p, 1776, 472, R(2) * armR)
        }
        if (armL) {
            turn(p, 1700, 494, R(1) * (1 - smooth(1692, 1708, x)))
            turn(p, 1750, 488, R(0) * armL)
        }
        if (head) turn(p, 1756, 476, R(4) * head)
        if (leg) {
            turn(p, 1700, 568, R(7) * (1 - smooth(1688, 1712, x)))
            turn(p, 1745, 560, R(6) * leg)
        }
        // Skirt hem flutters, and flares out in the pirouette.
        const hem = smooth(545, 600, y) * (1 - smooth(604, 611, y))
        p[0] += hem * (Math.sin(time * 5 + y * 0.09 + x * 0.05) * 2.6 + (x - ART.dancer.axis) * 0.22 * flare)
        p[1] += hem * Math.sin(time * 4.2 + x * 0.11) * 1.8 - hem * flare * 5
        turn(p, 1772, 532, R(5) * (1 - smooth(498, 556, y)))
        turn(p, 1770, 655, R(8))
        const c = Math.cos(yaw)
        // A flat cutout would vanish edge-on, so her body keeps some width as she turns.
        const least = 0.66 - 0.36 * smooth(12, 55, Math.abs(p[0] - ART.dancer.axis))
        const wide = c < 0 ? Math.min(c, -least) : Math.max(c, least)
        p[0] = ART.dancer.axis + (p[0] - ART.dancer.axis) * wide
        p[1] += pose[9]
        return p
    }
    let flare = 0
    const poseDancer = (dt) => {
        const D = ART.dancer
        const n = D.moves.length
        const count = (beat * 0.5) % n
        const i = Math.floor(count)
        const f = count - i
        const M = (k) => D.moves[(k + n) % n]
        for (let k = 0; k < 10; k++) {
            const [a, b, c, d] = [M(i - 1)[k], M(i)[k], M(i + 1)[k], M(i + 2)[k]]
            pose[k] = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f)
        }
        pose[9] = Math.max(0, pose[9]) // Never lifts off: her foot is hidden behind the tent.
        pose[0] += Math.sin(time * 2.3) * 4
        pose[2] += Math.sin(time * 2.1 + 1) * 4
        const spin = smooth(D.spin[0], D.spin[1], count)
        yaw = spin * Math.PI * 4
        flare = Math.sin(Math.PI * clamp((count - D.spin[0]) / (D.spin[1] - D.spin[0] + 0.3), 0, 1))
        ribbonTurn += dt * (2.5 + flare * 4 + energy)

        const data = danceMesh.data
        danceRest.forEach(([x, y], k) => {
            const [X, Y] = toScreen(bend(x, y))
            data.set([X, Y, (x - D.box[0]) / D.box[2], (y - D.box[1]) / D.box[3], 0], k * 5)
        })

        // Ribbon: starts in her raised hand and winds down round her. z decides front or back.
        const hand = bend(...D.hand)
        const unit = art.w / AW
        const pts = Array.from({ length: RIB_N + 1 }, (_, k) => {
            const u = k / RIB_N
            const a = ribbonTurn - u * 8.2
            const r = (34 + 66 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) ** 0.8) * (1 + flare * 0.12)
            const w = smooth(0, 0.26, u)
            const hx = D.axis + 2 + Math.cos(a) * r
            const hy = 425 + 165 * u + Math.sin(a) * 15 + Math.sin(time * 1.9 - u * 9) * 7
            const wide = 0.9 + 5.4 * (0.3 + 0.7 * Math.abs(Math.sin(a * 0.5 + u * 2.4 + 0.6))) * Math.sin(Math.PI * clamp(u * 0.9 + 0.06, 0, 1)) ** 0.7
            const [x, y] = toScreen([hand[0] + (hx - hand[0]) * w, hand[1] + (hy - hand[1]) * w])
            return { x, y, z: Math.sin(a) * w + (1 - w) * 0.2, h: (wide * unit + 0.8) * (1 - 0.75 * smooth(0.86, 1, u)) }
        })
        pts.forEach((p, k) => {
            const a = pts[Math.max(0, k - 1)]
            const b = pts[Math.min(RIB_N, k + 1)]
            const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
            p.nx = -(b.y - a.y) / l
            p.ny = (b.x - a.x) / l
        })
        const back = []
        const front = []
        for (let k = 0; k < RIB_N; k++) {
            const [a, b] = [pts[k], pts[k + 1]]
            const v = (p, e) => [p.x + p.nx * p.h * e, p.y + p.ny * p.h * e, e, p.h, 0.62 + 0.38 * clamp(p.z, -1, 1)]
            ;(a.z + b.z > 0 ? front : back).push(...v(a, -1), ...v(a, 1), ...v(b, -1), ...v(b, -1), ...v(a, 1), ...v(b, 1))
        }
        ribbonMesh.data.set(back, 0)
        ribbonMesh.data.set(front, back.length)
        ribbonMesh.back = back.length / 5
        ribbonMesh.front = front.length / 5
    }

    const drawActors = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, actors.f)
        gl.viewport(0, 0, W, H)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        const use = (prog, mesh, upload = true) => {
            gl.useProgram(prog.p)
            gl.bindVertexArray(mesh.vao)
            if (upload) {
                gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf)
                gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.data)
            }
            gl.uniform2f(prog.u('uRes'), W, H)
            gl.uniform2f(prog.u('uOff'), art.x, art.y)
            gl.uniform1f(prog.u('uW'), art.w)
        }
        use(filmP, filmMesh)
        gl.uniform1f(filmP.u('uRun'), filmRun)
        gl.uniform1f(filmP.u('uFrame'), ART.film.frame)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (FILM_N + 1) * 2)
        use(ribbonP, ribbonMesh)
        gl.drawArrays(gl.TRIANGLES, 0, ribbonMesh.back)
        use(danceP, danceMesh)
        bind(0, dancerT, danceP, 'uTex')
        gl.uniform3f(danceP.u('uRoof'), ...ART.dancer.roof)
        gl.drawElements(gl.TRIANGLES, danceMesh.count, gl.UNSIGNED_SHORT, 0)
        use(ribbonP, ribbonMesh, false)
        gl.drawArrays(gl.TRIANGLES, ribbonMesh.back, ribbonMesh.front)
        gl.disable(gl.BLEND)
        gl.bindVertexArray(quadVao)
    }

    /* ----- one frame ----- */
    const bind = (unit, tex, prog, name) => {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.uniform1i(prog.u(name), unit)
    }
    const segA = new Float32Array(24)
    const segB = new Float32Array(24)
    const burstA = new Float32Array(16)
    const burstB = new Float32Array(8)

    const tick = (rawDt) => {
        if (lost || !ink) return
        const dt = clamp(rawDt, 0.001, 0.05)
        time += dt
        beat += dt * (1.95 + energy * 0.35)
        energy += (energyTo - energy) * (1 - Math.exp(-dt * 4))
        ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 5))
        ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 5))
        if (intro.on) {
            intro.t += dt
            intro.base = 0.2 + 0.36 * smooth(0, 1.6, intro.t)
            intro.settle = smooth(0.2, 1.6, intro.t)
        }
        flash.v *= Math.exp(-dt * 5.5)
        bursts.forEach((b) => {
            if (b.age >= 0) b.age += dt
            if (b.age > b.hold + b.dry) b.age = -1
        })
        if (chips.on) chips.age += dt
        if (chips.age > 4) chips.on = false

        // Ink strokes this frame: pointer, spark, bird.
        let n = 0
        const stroke = (a, b, radius, amount, push = 0) => {
            if (n >= 6) return
            segA.set([a[0], a[1], b[0], b[1]], n * 4)
            segB.set([radius, amount, ((b[0] - a[0]) / H / dt) * push, ((b[1] - a[1]) / H / dt) * push], n * 4)
            n++
        }
        if (ptr.px !== null) {
            if (ptr.lx !== null) {
                const move = Math.hypot(ptr.px - ptr.lx, ptr.py - ptr.ly)
                if (move > 0.5) stroke([ptr.lx, ptr.ly], [ptr.px, ptr.py], (46 + Math.min(44, move * 0.8)) * dpr, 0.95, 0.12)
            }
            ptr.lx = ptr.px
            ptr.ly = ptr.py
        }
        let sparkGlow = 0
        let sparkAt = [-999, -999]
        if (intro.on) {
            if (spark.u >= 0) {
                spark.u += dt / 2.1
                if (spark.u >= 1) {
                    spark.u = -1
                    spark.wait = 1e9
                    spark.last = null
                    launchBird()
                } else {
                    sparkAt = toScreen(catmull(ART.wire, spark.u))
                    sparkGlow = smooth(0, 0.08, spark.u)
                    if (spark.last) stroke(spark.last, sparkAt, 17 * dpr, 0.8)
                    spark.last = sparkAt
                }
            } else if (bird.u < 0 && (spark.wait -= dt) <= 0) spark.u = 0
        }
        const wasFlying = bird.u >= 0
        const g = poseBird(dt)
        if (g > 0.2) {
            if (bird.last) stroke(bird.last, [bird.x, bird.y], 62 * dpr * (art.w / W > 1.5 ? 0.7 : 1), 0.95, 0.05)
            bird.last = [bird.x, bird.y]
        } else bird.last = null
        if (wasFlying && bird.u < 0) spark.wait = bird.wait

        gl.disable(gl.BLEND)
        gl.bindVertexArray(quadVao)
        gl.useProgram(inkP.p)
        gl.bindFramebuffer(gl.FRAMEBUFFER, ink[1].f)
        gl.viewport(0, 0, ink[1].w, ink[1].h)
        bind(0, ink[0].t, inkP, 'uPrev')
        gl.uniform2f(inkP.u('uSize'), ink[1].w, ink[1].h)
        gl.uniform2f(inkP.u('uRes'), W, H)
        gl.uniform1f(inkP.u('uDt'), dt)
        gl.uniform1f(inkP.u('uT'), time)
        gl.uniform4fv(inkP.u('uSeg'), segA)
        gl.uniform4fv(inkP.u('uSegP'), segB)
        gl.uniform1i(inkP.u('uN'), n)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        ink.reverse()

        poseFilm(dt)
        poseDancer(dt)
        drawActors()

        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.viewport(0, 0, W, H)
        gl.useProgram(mainP.p)
        bind(0, colorT, mainP, 'uColor')
        bind(1, baseT, mainP, 'uBase')
        bind(2, regionT, mainP, 'uRegion')
        bind(3, wipeT, mainP, 'uWipe')
        bind(4, ink[0].t, mainP, 'uInk')
        bind(5, actors.t, mainP, 'uActors')
        bursts.forEach((b, i) => {
            burstA.set([b.x, b.y, b.age, b.r], i * 4)
            burstB.set([b.hold, b.dry], i * 2)
        })
        gl.uniform2f(mainP.u('uRes'), W, H)
        gl.uniform2f(mainP.u('uPtr'), ptr.x, ptr.y)
        gl.uniform2f(mainP.u('uOff'), art.x, art.y)
        gl.uniform3f(mainP.u('uSpark'), sparkAt[0], sparkAt[1], sparkGlow)
        gl.uniform1f(mainP.u('uW'), art.w)
        gl.uniform1f(mainP.u('uT'), time)
        gl.uniform1f(mainP.u('uDpr'), dpr)
        gl.uniform1f(mainP.u('uImgH'), imgAspect * AW)
        gl.uniform1f(mainP.u('uBaseA'), intro.base)
        gl.uniform1f(mainP.u('uSettle'), intro.settle)
        gl.uniform1f(mainP.u('uScroll'), scroll)
        gl.uniform1f(mainP.u('uEnergy'), energy)
        gl.uniform1f(mainP.u('uBeat'), beat)
        gl.uniform4fv(mainP.u('uBurst'), burstA)
        gl.uniform2fv(mainP.u('uBurstP'), burstB)
        gl.uniform3f(mainP.u('uFlash'), flash.x, flash.y, flash.v)
        gl.drawArrays(gl.TRIANGLES, 0, 3)

        if (intro.settle > 0.02 && scroll < 0.75) {
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
            gl.useProgram(birdP.p)
            gl.bindVertexArray(birdVao)
            gl.bindBuffer(gl.ARRAY_BUFFER, birdBuf)
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, birdData)
            bind(0, birdT, birdP, 'uTex')
            gl.uniform2f(birdP.u('uRes'), W, H)
            if (g > 0.01) {
                // Soft paper shadow, dropped further the higher it flies.
                gl.uniform2f(birdP.u('uShift'), 16 * g * dpr, 44 * g * dpr)
                gl.uniform1f(birdP.u('uShadow'), 0.13 * g)
                // The stencil lets each pixel darken once, so folds do not show through the shadow.
                gl.clear(gl.STENCIL_BUFFER_BIT)
                gl.enable(gl.STENCIL_TEST)
                gl.stencilFunc(gl.EQUAL, 0, 0xff)
                gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR)
                gl.drawArrays(gl.TRIANGLES, 0, nTri * 3)
                gl.disable(gl.STENCIL_TEST)
            }
            gl.uniform2f(birdP.u('uShift'), 0, 0)
            gl.uniform1f(birdP.u('uShadow'), 0)
            gl.drawArrays(gl.TRIANGLES, 0, nTri * 3)
            if (chips.on) {
                gl.useProgram(chipP.p)
                gl.bindVertexArray(chipVao)
                gl.uniform2f(chipP.u('uRes'), W, H)
                gl.uniform2f(chipP.u('uO'), chips.x, chips.y)
                gl.uniform1f(chipP.u('uAge'), chips.age)
                gl.uniform1f(chipP.u('uDpr'), dpr)
                gl.uniform1f(chipP.u('uPow'), chips.pow)
                gl.drawArrays(gl.POINTS, 0, N_CHIPS)
            }
        }
        gl.bindVertexArray(null)

        // Slow device: trade sharpness for smoothness, in at most two steps.
        if (intro.t > 2 && rawDt < 0.25) {
            perf.sum += rawDt
            if (++perf.n >= 50) {
                if (perf.sum / perf.n > 0.026 && quality > 0.5) {
                    quality -= 0.25
                    resize()
                }
                perf.sum = perf.n = 0
            }
        }
    }
    const perf = { sum: 0, n: 0 }

    const onLost = (e) => {
        e.preventDefault()
        lost = true
        api.onLost?.()
    }
    canvas.addEventListener('webglcontextlost', onLost)
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    // Public methods take CSS pixels relative to the canvas.
    const api = {
        tick,
        onLost: null,
        /** Camera flash: floods the whole hero with colour from (x, y). */
        flash(x, y, { first = false } = {}) {
            const X = x * dpr
            const Y = y * dpr
            if (first) {
                intro.on = true
                spark.wait = 2.6
            }
            Object.assign(flash, { x: X, y: Y, v: first ? 0.95 : 0.6 })
            addBurst(X, Y, Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y)) * 1.35, 3.1, 2.6, W * 0.42)
        },
        /** Smaller splash for clicks and taps. */
        splash(x, y) {
            addBurst(x * dpr, y * dpr, Math.min(W, H * 1.6) * 0.2, 1.5, 1.8, 190 * dpr)
        },
        pointer(x, y) {
            ptr.px = x * dpr
            ptr.py = y * dpr
            ptr.tx = ptr.px / W - 0.5
            ptr.ty = ptr.py / H - 0.5
            // Get close to the perched bird and it takes off.
            if (intro.t > 6 && bird.u < 0 && spark.u < 0 && Math.hypot(ptr.px - bird.x, ptr.py - bird.y) < (110 * art.w) / AW) launchBird()
        },
        pointerEnd() {
            ptr.px = ptr.py = ptr.lx = ptr.ly = null
            ptr.tx = ptr.ty = 0
        },
        setScroll(v) {
            scroll = clamp(v, 0, 1)
        },
        /** 0 = calm, 1 = the stage goes wild. */
        setEnergy(v) {
            energyTo = clamp(v, 0, 1)
        },
        /** Centre of the stage in CSS pixels: flash origin when the camera is hidden. */
        stagePoint() {
            return toScreen([838, 560]).map((v) => v / dpr)
        },
        destroy() {
            ro.disconnect()
            canvas.removeEventListener('webglcontextlost', onLost)
            freeInk()
            ;[colorT, baseT, birdT, dancerT, regionT, wipeT].forEach((t) => gl.deleteTexture(t))
            ;[filmMesh, danceMesh, ribbonMesh].forEach((m) => {
                gl.deleteVertexArray(m.vao)
                gl.deleteBuffer(m.buf)
                if (m.ibo) gl.deleteBuffer(m.ibo)
            })
            ;[birdBuf, chipBuf].forEach((b) => gl.deleteBuffer(b))
            ;[quadVao, birdVao, chipVao].forEach((v) => gl.deleteVertexArray(v))
            ;[inkP, mainP, birdP, chipP, filmP, danceP, ribbonP].forEach((p) => gl.deleteProgram(p.p))
            lost = true
        },
    }
    return api
}