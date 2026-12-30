// 舞台：米友仁《云山图》（1130，克利夫兰艺术博物馆，CC0）作底的横卷、宣纸 + 78 张有厚度的牌。坐标单位是 CSS 像素，原点在画布中心。
const pic = (n) =>
  new Promise((ok, no) => {
    const go = () => {
      const i = new Image();
      i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); // 先解码好再用，免得翻牌时卡一下
      i.onerror = no;
      i.src = INK[n];
    };
    if (window.INK?.[n]) return go();
    const s = document.createElement('script');
    s.src = `ink/${n}.js?v=10`; // 换过牌面就把版本号加一
    s.onload = go;
    s.onerror = no;
    document.head.append(s);
  });
function makeStage(cv, calm) {
  if (!window.THREE) return null;
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const T = THREE,
    V2 = T.Vector2,
    V3 = T.Vector3,
    ren = new T.WebGLRenderer({ canvas: cv, context: gl, antialias: true });
  ren.autoClear = false;
  let W = 1,
    H = 1,
    D = 1,
    dpr = Math.min(devicePixelRatio || 1, 2);
  const cam = new T.PerspectiveCamera(35, 1, 10, 9000),
    sc = new T.Scene(),
    sh2 = new T.Scene(),
    ds = new T.Scene(),
    ts = new T.Scene(),
    tops = new T.Scene(),
    flat = new T.Scene(),
    ocam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  flat.add(quad);
  const tx = (img, mip) => {
    const t = new T.Texture(img);
    if (!mip) t.format = T.LuminanceFormat;
    t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter;
    t.generateMipmaps = !!mip;
    t.anisotropy = mip ? Math.min(8, ren.capabilities.getMaxAnisotropy()) : 1;
    t.needsUpdate = true;
    return t;
  };
  const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const NO =
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}';
  const mk = (u, f) =>
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: VS,
      fragmentShader: 'varying vec2 v;' + f,
      depthTest: false,
      depthWrite: false,
    });
  const U = (v) => ({ value: v }),
    asp = U(1);
  // —— 宣纸的纹理，只在尺寸变化时算一次
  let pap;
  const papT = U(null);
  const M = {
    pap: mk(
      { asp },
      NO +
        'uniform float asp;void main(){vec2 x=v*vec2(asp,1.)*300.;vec2 z=x+vec2(ns(x*.045),ns(x*.05+20.))*34.;float f=0.;for(int i=0;i<4;i++){float g=float(i)*.83+.3;vec2 k=mat2(cos(g),sin(g),-sin(g),cos(g))*z;float h=ns(vec2(k.x*.07,k.y*.95)+float(i)*17.);f+=h*h*h*1.1;}f=clamp(f*.9,0.,1.);float b=fb(x*.11+3.);gl_FragColor=vec4(f,b,ns(x*2.3)*.55+ns(x*1.1+5.)*.45,1.);}',
    ),
  };
  const pass = (m, to) => {
    quad.material = m;
    ren.setRenderTarget(to);
    ren.render(flat, ocam);
  };
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  // —— 横卷：原画只取墨色。云气在山间走，手到处云气让开；卷子随步骤向左展开
  const PA = 4.4321,
    bg = mk(
      {
        B: U(blank),
        Q: papT,
        asp,
        sc: U(1),
        of: U(0),
        c: U(0.8),
        t: U(0),
        veil: U(0),
        on: U(0),
        m: U(new V2()),
        mp: U(new V2(0.5, 0.5)),
        ms: U(0),
        lb: U(new T.Vector4(0.5, 0.5, 0.1, 0)),
        lh: U(0.075),
        ni: U(0),
        nc: U(new V2(0.5, 0.5)),
        rg: U(new T.Vector4(0.5, 0.5, 0, 0)),
      },
      NO +
        `uniform sampler2D B,Q;uniform float asp,sc,of,c,t,veil,on,ms;uniform vec2 m,mp;uniform vec4 lb,rg;uniform float lh;uniform float ni;uniform vec2 nc;
 float I(vec2 p){float e=smoothstep(0.,.02,p.y)*smoothstep(1.,.985,p.y)*smoothstep(-.02,.01,p.x)*smoothstep(1.02,.99,p.x);p=clamp(p,.003,.997);float k=step(.5,p.x),a=texture2D(B,vec2((p.x-k*.49)/.51,1.-(k+p.y)*.5)).r;return a*a*e;}
 void main(){vec2 a=vec2(asp,1.),u=(v-nc)*(1.-.085*ni*ni*(3.-2.*ni))+nc,p=vec2(c+(u.x-.5)*asp/(sc*${PA}),((1.-u.y)-of)/sc);vec3 q=texture2D(Q,v).rgb;p-=vec2(m.x*mix(.0012,.0085,clamp(p.y,0.,1.)),-m.y*.006*p.y);
 vec2 z=vec2(p.x*${PA},p.y);float d=I(p),f1=fb(vec2(z.x*1.9-t*.020,z.y*6.5+t*.006)),f2=fb(vec2(z.x*3.1+t*.013+5.,z.y*9.-t*.004));
 float ms1=smoothstep(.44,.74,f1)*.80+smoothstep(.52,.78,f2)*.40;ms1*=smoothstep(.20,.36,p.y)*smoothstep(.98,.60,p.y);vec2 o=(v-mp)*a;ms1*=1.-ms*.92*exp(-dot(o,o)*16.);d*=1.-clamp(ms1,0.,.93);
 d*=1.-.4*lb.w; // 首页的山水只作衬景
 float w=clamp(on*1.75-(1.-v.x)*.9-fb(v*a*5.)*.5,0.,1.);d*=smoothstep(0.,.35,w);float d0=d,rr=(length((v-rg.xy)*a)-rg.z+(fb(v*a*7.)-.5)*.10)/(.05+rg.z*.16),wv=rg.w*exp(-rr*rr);
 vec2 e=(v-vec2(.5,.56))*vec2(1.15,1.25);float ve=clamp(veil*exp(-dot(e,e)*4.5)+veil*.22,0.,.95);
 vec2 l=(v-lb.xy)/vec2(lb.z,lh);d*=(1.-ve)*(.92+.16*q.b)*(1.-lb.w*.82*exp(-dot(l,l)*dot(l,l)*.7));d*=1.+wv*1.1;
 vec3 pp=vec3(.968,.962,.942)*(1.-.022*q.r-.022*q.b-.018*(q.g-.4));vec3 k=pp*exp(-3.05*d*vec3(1.,.985,.95));
 k=mix(k,vec3(.969,.969,.957),smoothstep(.30,.03,v.y)*smoothstep(.70,.80,veil)); // 入夜：墨从牌下洇满整张纸，山水反白，像一张拓片
 if(ni>.001){vec2 o2=(v-nc)*a;float r=length(o2),n=fb(v*a*4.5+2.)*.42+fb(v*a*17.)*.13+q.b*.12,N=ni*(length(a)+.85)-r-n,on2=smoothstep(0.,.13,N);
  float mt=1.-exp(-2.3*d0),vg=.34+.66*smoothstep(.05,.75,r)*smoothstep(1.35,.55,r);vec3 kn=vec3(.040,.041,.045)+vec3(.012)*q.b+vec3(.70,.69,.66)*mt*(.38+.26*q.b)*vg*(1.+wv*2.2)+vec3(.75,.74,.70)*wv*(.06+.05*q.b)+vec3(.20,.195,.18)*exp(-r*r*5.5)*ni*(.8+.4*q.b);
  k*=1.-.55*smoothstep(-.16,0.,N);k=mix(k,kn,on2);}
 gl_FragColor=vec4(k,1.);}`,
    );
  // 背景先画到一张图上，再铺到屏幕：分辨率以原画为限，静止时隔几帧才重画
  let bgT = null,
    bgN = 0,
    bgK = '';
  const blit = mk(
    { B: U(null) },
    'uniform sampler2D B;void main(){vec3 c=texture2D(B,v).rgb;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/255.,1.);}',
  );
  const pan = { c: 0.8, v: 0, t: 0.8, o: 0, half: () => W / H / (bg.uniforms.sc.value * PA) / 2 };
  // —— 牌的形体：圆角、有厚度。抽出来的牌用细网格，可弯；叠着的牌只用得到牌背和侧边，一次画完整副
  const TH = 0.0078, // 牌厚 / 牌宽。叠放时的层距必须比它大，见 app.js 的 GAP
    RD = 0.05,
    HW = 0.5,
    HH = 0.8333,
    mkGeo = (p, n, ix) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      g.setIndex(ix);
      return g;
    },
    // 沿着轮廓立一圈侧边
    wall = (p, n, ix, lp) => {
      const o = p.length / 3,
        L = lp.length;
      for (let i = 0; i <= L; i++) {
        const c = lp[i % L],
          A = lp[(i - 1 + L) % L],
          B = lp[(i + 1) % L],
          l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        for (const z of [1, -1]) {
          p.push(c[0], c[1], (z * TH) / 2);
          n.push((B[1] - A[1]) / l, -(B[0] - A[0]) / l, 0);
        }
      }
      for (let i = 0; i < L; i++) {
        const a = o + i * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    },
    geo = (() => {
      const e = [0, 0.16, 0.34, 0.54, 0.76, 1],
        ax = (h, n) => {
          const o = e.map((k) => -h + RD * k);
          for (let i = 1; i < n; i++) o.push(-h + RD + ((2 * h - 2 * RD) * i) / n);
          return [...o, ...e.map((k) => h - RD * k).reverse()];
        },
        X = ax(HW, 8),
        Y = ax(HH, 12),
        nx = X.length,
        ny = Y.length,
        p = [],
        n = [],
        ix = [],
        rd = (x, y) => {
          const a = Math.abs(x) - HW + RD,
            b = Math.abs(y) - HH + RD;
          if (a > 0 && b > 0) {
            const k = Math.max(a, b) / Math.hypot(a, b);
            return [Math.sign(x) * (HW - RD + a * k), Math.sign(y) * (HH - RD + b * k)];
          }
          return [x, y];
        };
      for (const s of [1, -1]) {
        const o = p.length / 3;
        for (const y of Y)
          for (const x of X) {
            const c = rd(x, y);
            p.push(c[0], c[1], (s * TH) / 2);
            n.push(0, 0, s);
          }
        for (let j = 0; j < ny - 1; j++)
          for (let i = 0; i < nx - 1; i++) {
            const a = o + j * nx + i,
              b = a + 1,
              c = a + nx,
              d = c + 1;
            s > 0 ? ix.push(a, b, d, a, d, c) : ix.push(a, d, b, a, c, d);
          }
      }
      const lp = [];
      for (let i = 0; i < nx; i++) lp.push([X[i], Y[0]]);
      for (let j = 1; j < ny; j++) lp.push([X[nx - 1], Y[j]]);
      for (let i = nx - 2; i >= 0; i--) lp.push([X[i], Y[ny - 1]]);
      for (let j = ny - 2; j > 0; j--) lp.push([X[0], Y[j]]);
      wall(p, n, ix, lp.map((c) => rd(...c)));
      return mkGeo(p, n, ix);
    })(),
    geoLo = (() => {
      const lp = [],
        p = [],
        n = [],
        ix = [];
      for (const [x, y, a] of [
        [HW, -HH, -90],
        [HW, HH, 0],
        [-HW, HH, 90],
        [-HW, -HH, 180],
      ])
        for (let i = 0; i <= 7; i++) {
          const t = ((a + (i * 90) / 7) * Math.PI) / 180;
          lp.push([
            x - Math.sign(x) * RD + Math.cos(t) * RD,
            y - Math.sign(y) * RD + Math.sin(t) * RD,
          ]);
        }
      for (const c of lp) {
        p.push(c[0], c[1], -TH / 2);
        n.push(0, 0, -1);
      }
      for (let i = 1; i < lp.length - 1; i++) ix.push(0, i + 1, i);
      wall(p, n, ix, lp);
      return mkGeo(p, n, ix);
    })();
  const light = U(new V3(0, 300, 900)),
    back = U(blank);
  // 倒角：离边不到 1.4% 牌宽的地方，法线向外倒，受光的一侧亮，背光的一侧暗
  const LIB =
    NO +
    `uniform sampler2D back;uniform vec3 light;varying vec3 p,n,w,e,tx,ty;varying float sd;
 float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
 float box(vec2 q){vec2 b=abs(q)-vec2(${HW - RD},${HH - RD});return length(max(b,0.))+min(max(b.x,b.y),0.)-${RD};}
 vec3 bev(vec3 N,float ed){vec2 b=abs(p.xy)-vec2(${HW - RD},${HH - RD});vec2 g=(b.x>0.&&b.y>0.)?normalize(b):(b.x>b.y?vec2(1.,0.):vec2(0.,1.));g*=sign(p.xy);return normalize(N+(tx*g.x+ty*g.y)*smoothstep(.014,0.,ed)*.85);}
 vec3 bk(vec3 N,vec3 L,vec3 E,float ed,float gl){vec2 u=p.xy/vec2(1.,1.6667)+.5;u.x=1.-u.x;vec3 B=bev(N,ed),H=normalize(L+E),E2=normalize(e);vec2 k=E2.xy/max(-E2.z,.35);k.x=-k.x;
  vec3 a=texture2D(back,clamp(u-k*.012,.004,.996),-.4).rgb;float nl=max(dot(B,L),0.),nh=max(dot(B,H),0.),s1=pow(nh,90.),s2=pow(nh,14.),f=smoothstep(.22,.6,lu(a));
  vec3 c=a*(.55+.6*nl)+s2*.10+s1*.16+f*s2*.5;c+=smoothstep(.013,.003,ed)*(.045+.13*nl+gl*.42);return c+gl*f*.2;}
 vec3 side(vec3 N,vec3 L){float z=p.z/${TH},q=.72+.28*smoothstep(-.5,-.2,z)*smoothstep(.5,.2,z);
  q=mix(q,.88,smoothstep(.25,.7,fwidth(z))); // 一张牌厚不到两个像素时用平均亮度，免得起摩尔纹
  return vec3(.86,.855,.84)*(.70+.36*max(dot(N,L),0.))*q;}`;
  const FACE = [540, 900]; // 牌面图的像素
  const CV =
    'uniform vec2 bend;varying vec3 p,n,w,e,tx,ty;varying float sd;void main(){vec3 o=position;o.z+=bend.x*o.x*o.x*2.+bend.y*o.y*o.y*.8;vec3 m=normal;m.xy-=vec2(4.*bend.x*o.x,1.6*bend.y*o.y)*sign(m.z)*abs(m.z);p=position;sd=normal.z;n=normalMatrix*normalize(m);tx=normalize(normalMatrix*vec3(1.,0.,0.));ty=normalize(normalMatrix*vec3(0.,1.,0.));vec4 q=modelViewMatrix*vec4(o,1.);w=q.xyz;e=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-o;gl_Position=projectionMatrix*q;}';
  const CF =
    LIB +
    `uniform sampler2D face;uniform float rev,open,glow,lum,al;
 // 放大看时用 Catmull-Rom 取样，线条比双线性干净；缩小时偏向清晰的一级
 vec3 art(vec2 u){vec2 S=vec2(${FACE.join('.,')}.),d=fwidth(u)*S;vec3 a=texture2D(face,u,-.5).rgb;float m=max(d.x,d.y);if(m>1.)return a;
  vec2 x=u*S,c=floor(x-.5)+.5,f=x-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),g=w1+w2,t0=(c-1.)/S,t3=(c+2.)/S,t1=(c+w2/g)/S;
  vec3 r=textureLod(face,vec2(t1.x,t0.y),0.).rgb*g.x*w0.y+textureLod(face,vec2(t0.x,t1.y),0.).rgb*w0.x*g.y+textureLod(face,t1,0.).rgb*g.x*g.y+textureLod(face,vec2(t3.x,t1.y),0.).rgb*w3.x*g.y+textureLod(face,vec2(t1.x,t3.y),0.).rgb*g.x*w3.y;
  r/=g.x*w0.y+w0.x*g.y+g.x*g.y+w3.x*g.y+g.x*w3.y;return mix(clamp(r,0.,1.),a,smoothstep(.8,1.,m));}
 void main(){vec3 N=normalize(n),L=normalize(light-w),E=normalize(-w);float ed=-box(p.xy);vec3 c;
 if(sd>.5){vec2 u=p.xy/vec2(1.,1.6667)+.5;vec3 E2=normalize(e);vec2 k=E2.xy/max(E2.z,.35);if(rev>.5){u=1.-u;k=-k;}
  float d=1.-lu(textureLod(face,u,3.6).rgb);vec2 t=clamp(u-k*vec2(1.,.6)*(d-.12)*.036,.004,.996);vec3 a=art(t);float dk=1.-lu(a),rd=clamp((a.r-a.g)*2.,0.,1.),o=1.,wt=0.;
  vec2 fb2=vec2(ns(u*vec2(260.,434.)),ns(u*vec2(260.,434.)+31.))-.5;N=normalize(N+(tx*fb2.x+ty*fb2.y)*.05*(1.-dk*.7));
  vec3 B=bev(N,ed),H=normalize(L+E);float nl=max(dot(B,L),0.),nh=max(dot(B,H),0.),s1=pow(nh,90.),s2=pow(nh,14.);
  if(open<1.){vec3 pp=vec3(.965,.961,.945)*(1.-.035*fb(u*vec2(160.,266.)));float r=length((u-.5)*vec2(1.,1.667)),m=open*1.62-r-fb(u*vec2(5.,8.3)+3.)*.42-fb(u*vec2(24.,40.))*.1;o=smoothstep(0.,.2,m);wt=exp(-pow((m-.04)/.07,2.))*step(.001,open)*(1.-smoothstep(.8,1.,open));a=mix(pp,a,o);}
  c=a*(1.-.62*wt)*(.78+.25*nl);c+=s1*(.03+.19*dk*o+.2*rd)+s2*(.015+.03*dk*o);c*=1.-.10*smoothstep(.007,0.,ed);}
 else if(sd<-.5)c=bk(N,L,E,ed,glow);
 else c=side(N,L);
 gl_FragColor=vec4(c*lum,al);}`;
  // 叠着的牌：nb 是压在上面那张牌的相对位置（x、y、转角），在它边上落一道贴紧的影子
  const pack = (() => {
    const g = new T.InstancedBufferGeometry().copy(geoLo),
      nb = new T.InstancedBufferAttribute(new Float32Array(78 * 4), 4);
    nb.setUsage(T.DynamicDrawUsage);
    g.setAttribute('nb', nb);
    const m = new T.InstancedMesh(
      g,
      new T.ShaderMaterial({
        uniforms: { back, light },
        vertexShader:
          'attribute vec4 nb;varying vec4 k;varying vec3 p,n,w,e,tx,ty;varying float sd;void main(){mat4 M=modelViewMatrix*instanceMatrix;mat3 R=mat3(normalize(M[0].xyz),normalize(M[1].xyz),normalize(M[2].xyz));k=nb;p=position;sd=normal.z;n=R*normal;tx=R[0];ty=R[1];vec4 q=M*vec4(position,1.);w=q.xyz;e=(-M[3].xyz)*R/length(M[0].xyz)-position;gl_Position=projectionMatrix*q;}',
        fragmentShader:
          LIB +
          `varying vec4 k;void main(){vec3 N=normalize(n),L=normalize(light-w),E=normalize(-w);vec3 c=sd<-.5?bk(N,L,E,-box(p.xy),k.w):side(N,L);
 if(k.x<8.){vec2 q=vec2(-p.x,p.y)-k.xy;float a=k.z;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float d=max(box(q),0.);c*=1.-.76*exp(-d/.035)-.18*exp(-d/.16);}
 gl_FragColor=vec4(c,1.);}`,
      }),
      78,
    );
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.renderOrder = 1;
    m.count = 0;
    sc.add(m);
    return m;
  })();
  const sg = new T.PlaneGeometry(1.9, 2.6),
    SM = () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { a: U(0), s: U(0.1) },
        vertexShader:
          'varying vec2 x;void main(){x=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        // 近处一圈实的，外面一圈虚的；牌离得越高，实的越淡
        fragmentShader:
          'varying vec2 x;uniform float a,s;void main(){vec2 b=abs(x)-vec2(.5,.8333)+s;float d=length(max(b,0.))+min(max(b.x,b.y),0.)-s;float k=1.-smoothstep(-s*1.3,s*2.4,d),c=exp(-max(d,0.)/.02)*smoothstep(.2,.07,s);gl_FragColor=vec4(.05,.05,.06,a*min(1.,k*k*.85+c*.35));}',
      });
  const PK = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sp', 's'],
    mkP = () => ({ x: 0, y: 600, z: 0, rx: 0, ry: Math.PI, rz: 0, sp: 0, s: 100 });
  // kin 为真：牌在牌堆或牌扇里，位置由 app.js 直接给出；为假：抽出来的牌，用弹簧追目标
  const cards = [...Array(78)].map((_, i) => ({
    i,
    kin: true,
    m: null,
    u: null,
    sh: null,
    mat: new T.Matrix4(),
    nb: [9, 0, 0],
    w: i,
    p: mkP(),
    v: Object.fromEntries(PK.map((k) => [k, 0])),
    t: mkP(),
    k: 120,
    c: 19,
    shade: 0,
    sa: 0,
    open: 0,
    glow: 0,
    gl: 0,
    lum: 1,
    id: -1,
  }));
  const pool = [];
  const lend = (c) => {
    if (c.m) return;
    const m =
      pool.pop() ||
      new T.Mesh(
        geo,
        new T.ShaderMaterial({
          uniforms: {
            face: U(blank),
            back,
            light,
            rev: U(0),
            open: U(0),
            glow: U(0),
            lum: U(1),
            al: U(1),
            bend: U(new V2()),
          },
          vertexShader: CV,
          fragmentShader: CF,
        }),
      );
    m.frustumCulled = false;
    m.visible = false;
    c.m = m;
    c.u = m.material.uniforms;
    c.u.lum.value = 1;
    c.onTop = false;
    c.fd = 1;
    sc.add(m);
  };
  const giveBack = (c) => {
    c.kin = true;
    c.id = -1;
    c.top = c.onTop = false;
    c.lum = c.al = c.fd = 1;
    if (!c.m) return;
    const f = c.u.face;
    if (f.value !== blank) f.value.dispose();
    f.value = blank;
    c.m.parent?.remove(c.m);
    pool.push(c.m);
    c.m = c.u = null;
  };
  const dim = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { a: U(0), asp },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        NO +
        'varying vec2 v;uniform float a,asp;void main(){float n=fb(v*vec2(asp,1.)*4.);gl_FragColor=vec4(.969,.969,.957,smoothstep(0.,.45,a*1.5-n*.5)*.95);}',
    }),
  );
  ds.add(dim);
  // 弹雪：翻过侧面那一刻，白点从牌缝里弹出来，慢慢停住、化掉
  const NP = 150,
    pp = new Float32Array(NP * 3),
    pa = new Float32Array(NP),
    ps = new Float32Array(NP),
    pv = [],
    pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  pg.setAttribute('a', new T.BufferAttribute(pa, 1));
  pg.setAttribute('s', new T.BufferAttribute(ps, 1));
  const pts = new T.Points(
    pg,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'attribute float a,s;varying float o;void main(){o=a;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=s;gl_Position=projectionMatrix*q;}',
      fragmentShader:
        'varying float o;void main(){float l=length(gl_PointCoord-.5);gl_FragColor=vec4(.96,.955,.93,o*smoothstep(.5,.28,l));}',
    }),
  );
  pts.frustumCulled = false;
  pts.visible = false;
  pts.renderOrder = 3;
  tops.add(pts);
  let pt = 9;
  const burst = () => {
    if (calm) return;
    const c = cards.reduce((m, c) => ((c.f || 0) > (m.f || 0) ? c : m), cards[0]).p;
    pt = 0;
    for (let i = 0; i < NP; i++) {
      const s = Math.random() < 0.5 ? -1 : 1,
        f = Math.random() ** 1.7,
        y = (Math.random() - 0.5) * 1.7;
      pp[i * 3] = c.x;
      pp[i * 3 + 1] = c.y + y * c.s;
      pp[i * 3 + 2] = c.z + 20;
      pv[i] = [
        s * (0.25 + f * 4.2) * c.s,
        (y * 0.9 + (Math.random() - 0.5) * 1.3) * c.s * (0.4 + f),
        (Math.random() - 0.3) * c.s * 1.6,
      ];
      ps[i] = (1.6 + Math.random() ** 5 * 10) * dpr;
      pa[i] = 0.35 + Math.random() * 0.65;
    }
    pg.attributes.s.needsUpdate = true;
    pg.attributes.a.needsUpdate = true;
    pts.visible = true;
  };
  const snow = (dt) => {
    if (!pts.visible) return;
    pt += dt;
    const k = Math.exp(-dt * 2.3);
    for (let i = 0; i < NP; i++) {
      const v = pv[i];
      for (let j = 0; j < 3; j++) {
        v[j] *= k;
        pp[i * 3 + j] += v[j] * dt;
      }
      pp[i * 3 + 1] -= dt * 9;
      if (pt > 0.9) pa[i] *= Math.exp(-dt * (1.2 + (i % 7) * 0.25));
    }
    pg.attributes.position.needsUpdate = true;
    pg.attributes.a.needsUpdate = true;
    if (pt > 5) pts.visible = false;
  };
  const ring = (x, y, k) => {
    if (calm) return;
    const r = bg.uniforms.rg.value;
    r.set(x / W, 1 - y / H, 0.02, k);
    rk = k;
  };
  let rk = 0;
  const shadow = (c, dt) => {
    c.sa += ((c.gone || !c.vis ? 0 : c.shade) - c.sa) * Math.min(1, dt * (c.gone ? 14 : 6));
    if (c.sa < 0.01) {
      if (c.sh) c.sh.visible = false;
      return;
    }
    if (!c.sh) {
      c.sh = new T.Mesh(sg, SM());
      c.sh.renderOrder = -1;
      sh2.add(c.sh);
    }
    const s = c.sh,
      p = c.p,
      f = Math.max(0, p.z) + 18,
      z = Math.max(-6, Math.min(172, p.z - 150)),
      up = c.onTop && (c.top || st.dim > 0),
      to = up ? ts : !c.onTop && !c.kin && p.z > 200 ? sc : sh2;
    if (s.parent !== to) to.add(s);
    s.visible = true;
    s.material.uniforms.a.value = c.sa;
    s.position.set(p.x - st.ptr.x * 0.012 * (1 + f / 40), p.y - f * 0.34 - 6, z);
    s.rotation.z = p.rz - (c.kin ? p.sp : 0);
    s.scale.set(p.s * Math.max(0.14, Math.abs(Math.cos(p.ry))), p.s * Math.abs(Math.cos(p.rx)), 1);
    s.material.uniforms.s.value = Math.min(0.3, 0.06 + f / 900);
  };
  const vp = new V3(),
    vs = new V3(),
    qr = new T.Quaternion(),
    qz = new T.Quaternion(),
    qt = new T.Quaternion(),
    AX = [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)];
  const st = {
    cards,
    veil: 0,
    dim: 0,
    act: 0,
    night: 0,
    nc: null,
    ring,
    burst,
    pan,
    ptr: { x: 0, y: 0 },
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    get D() {
      return D;
    },
    tick: null,
    fps: 0,
  };
  // 抽出来的牌才需要牌面：从池子里取一张网格，回到牌堆时还回去
  const setFace = (c, id, rev) => {
    lend(c);
    c.u.rev.value = rev;
    if (c.id === id && c.u.face.value !== blank) return Promise.resolve();
    c.id = id;
    return pic(id).then((im) => {
      if (c.id !== id || !c.u) return;
      const o = c.u.face.value;
      c.u.face.value = tx(im, true);
      if (o !== blank) o.dispose();
    });
  };
  st.setFace = setFace;
  st.giveBack = giveBack;
  let bk = '';
  const setBg = () => {
    const k = W >= 900 ? 'mi-l' : 'mi-p';
    if (k === bk) return;
    bk = k;
    pic(k).then((im) => {
      if (bk !== k) return;
      const o = bg.uniforms.B.value;
      bg.uniforms.B.value = tx(im);
      if (o !== blank) o.dispose();
    });
  };
  pic('back').then((im) => (back.value = tx(im, true)));
  const sizeBg = () => {
    const k = Math.min(dpr, 1400 / H),
      w = Math.round(W * k),
      h = Math.round(H * k);
    if (bgT?.width === w && bgT.height === h) return;
    bgT?.dispose();
    bgT = new T.WebGLRenderTarget(w, h, {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      depthBuffer: false,
      generateMipmaps: false,
    });
    blit.uniforms.B.value = bgT.texture;
    bgN = 0;
  };
  st.size = () => {
    const w = cv.clientWidth,
      h = cv.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w;
    H = h;
    D = H / 2 / Math.tan((35 * Math.PI) / 360);
    cam.aspect = W / H;
    cam.position.z = D;
    cam.far = D + 3000;
    cam.updateProjectionMatrix();
    ren.setPixelRatio(dpr);
    ren.setSize(W, H, false);
    asp.value = W / H;
    dim.scale.set(W * 1.3, H * 1.3, 1);
    setBg();
    {
      const p = W / H < 1.1;
      bg.uniforms.sc.value = p ? 0.66 : 0.94;
      bg.uniforms.of.value = p ? 0.3 : 0.13;
    }
    pap?.dispose();
    pap = new T.WebGLRenderTarget(
      ...(W > H ? [Math.round((900 * W) / H), 900] : [800, Math.round((800 * H) / W)]),
      { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false },
    );
    pass(M.pap, pap);
    papT.value = pap.texture;
    ren.setRenderTarget(null);
    sizeBg();
  };
  let last = 0,
    acc = 0,
    cnt = 0,
    tt = 0,
    seen = true;
  const gal = document.getElementById('gal');
  new IntersectionObserver((e) => (seen = e[0].isIntersecting)).observe(cv);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden || (gal.open && gal.className !== 'bye')) { // 收藏馆铺满一屏时，后面不必画
      last = now;
      return;
    }
    const raw = (now - last) / 1000,
      dt = Math.min(0.05, Math.max(0.001, raw));
    last = now;
    tt += dt;
    if (raw < 0.3) {
      acc += raw;
      if (++cnt === 50) {
        st.fps = 50 / acc;
        if (st.fps < 42 && dpr > 1) {
          dpr = Math.max(1, dpr * 0.78);
          ren.setPixelRatio(dpr);
          ren.setSize(W, H, false);
          sizeBg();
        }
        acc = cnt = 0;
      }
    }
    st.tick?.(tt, dt);
    const n = Math.ceil(dt / 0.0085),
      h = dt / n;
    let hi = 0;
    const turn = (p) =>
      qr
        .setFromAxisAngle(AX[2], p.rz)
        .multiply(qz.setFromAxisAngle(AX[0], p.rx))
        .multiply(qt.setFromAxisAngle(AX[1], p.ry))
        .multiply(qz.setFromAxisAngle(AX[2], p.sp));
    const on = (p) =>
      Math.abs(p.y) < H * 0.5 + p.s * 1.1 && Math.abs(p.x) < W * 0.5 + p.s * 1.1;
    const stack = [];
    for (const c of cards) {
      const p = c.p,
        v = c.v,
        t = c.t;
      if (c.kin) {
        c.gl += (c.glow - c.gl) * Math.min(1, dt * 10);
        c.vis = !c.off && on(p);
        if (c.m) c.m.visible = false;
        if (c.vis) {
          c.mat.compose(vp.set(p.x, p.y, p.z), turn(p), vs.setScalar(p.s));
          stack.push(c);
        }
        shadow(c, dt);
        continue;
      }
      if (!c.m) continue;
      for (const k of ['rz', 'sp']) p[k] += Math.round((t[k] - p[k]) / 6.283185307) * 6.283185307;
      if (calm || c.snap) {
        for (const k of PK) {
          p[k] = t[k];
          v[k] = 0;
        }
        c.snap = false;
      } else
        for (let i = 0; i < n; i++)
          for (const k of PK) {
            const z = k === 'z' ? c.kz || 1 : 1; // 高低和平移可以一快一慢
            v[k] += ((t[k] - p[k]) * c.k * z - v[k] * c.c * Math.sqrt(z)) * h;
            p[k] += v[k] * h;
          }
      const u = c.u,
        b = u.bend.value;
      b.set(
        Math.max(-0.1, Math.min(0.1, v.ry * 0.012 - v.x * 0.00003)),
        Math.max(-0.12, Math.min(0.12, v.rx * 0.02 + v.y * 0.00005)),
      );
      if (c.open > 0 && c.open < 1) c.open = calm ? 1 : Math.min(1, c.open + dt / 2.1);
      u.open.value = c.open < 1 ? 1 - Math.pow(1 - c.open, 1.7) : 1;
      u.lum.value += ((c.lum ?? 1) - u.lum.value) * Math.min(1, dt * 9);
      c.gl += (c.glow - c.gl) * Math.min(1, dt * 10);
      u.glow.value = c.gl;
      const m = c.m;
      {
        // 正在归位的牌留在最上层，等白幕散了再落下；这时又点开另一张，它就地淡出，沉到白幕后面
        const was = c.onTop,
          gone = !!was && !c.top && st.dim > 0;
        c.fd = calm ? 1 : (c.fd ?? 1) + ((gone ? 0 : 1) - (c.fd ?? 1)) * Math.min(1, dt * 11);
        c.gone = gone;
        c.onTop = !!c.top || (gone ? c.fd > 0.05 && !calm : !!was && (p.z > 45 || dim.visible));
        if (c.onTop !== !!was) (c.onTop ? tops : sc).add(m);
        if (c.onTop) hi = Math.max(hi, p.z);
      }
      {
        const o = (c.al ?? 1) * c.fd;
        u.al.value = o;
        m.material.transparent = o < 0.995;
      }
      c.vis = m.visible = (c.al ?? 1) * c.fd > 0.01 && on(p);
      m.position.set(p.x, p.y, p.z);
      m.scale.setScalar(p.s);
      m.quaternion.copy(turn(p));
      c.mat.compose(m.position, m.quaternion, m.scale);
      shadow(c, dt);
    }
    // 从上往下画，被压住的部分直接跳过
    stack.sort((a, b) => b.w - a.w);
    stack.forEach((c, i) => {
      pack.setMatrixAt(i, c.mat);
      pack.geometry.attributes.nb.setXYZW(i, c.nb[0], c.nb[1], c.nb[2], c.gl);
    });
    pack.count = stack.length;
    pack.visible = stack.length > 0;
    pack.instanceMatrix.needsUpdate = pack.geometry.attributes.nb.needsUpdate = true;
    light.value.x += (st.ptr.x * 0.9 - light.value.x) * Math.min(1, dt * 5);
    light.value.y += (-st.ptr.y * 0.9 + H * 0.18 - light.value.y) * Math.min(1, dt * 5);
    light.value.z = -D + H * 0.62 + hi * 0.62;
    const B = bg.uniforms;
    B.veil.value += (st.veil - B.veil.value) * Math.min(1, dt * 2.2);
    if (B.B.value !== blank) B.on.value = calm ? 1 : Math.min(1, B.on.value + dt * 0.36);
    B.t.value = calm ? 0 : tt;
    B.m.value.set(light.value.x / W, light.value.y / H);
    {
      const h = Math.min(0.5, pan.half()),
        g = Math.max(h, Math.min(1 - h, pan.t + pan.o + (calm ? 0 : Math.sin(tt * 0.045) * 0.006)));
      if (calm) pan.c = g;
      else {
        const x = pan.drag ? 30 : 1.5,
          d = pan.drag ? 11 : 2.6;
        pan.v += ((g - pan.c) * x - pan.v * d) * dt;
        pan.c += pan.v * dt;
      }
      B.c.value = pan.c;
    }
    st.act = Math.max(0, st.act - dt * 0.22);
    {
      const l = st.lab,
        q = B.lb.value;
      if (l) {
        q.x = (l.left + l.width / 2) / W;
        q.y = 1 - (l.top + l.height / 2) / H;
        q.z = (l.width / W) * 0.62 + 0.02;
        B.lh.value = Math.max(0.075, (l.height / H) * 0.62);
      }
      q.w += ((l ? 1 : 0) - q.w) * Math.min(1, dt * 4);
    }
    B.ms.value += (Math.min(1, st.act * 1.6) - B.ms.value) * Math.min(1, dt * 2.2);
    {
      const k = Math.min(1, dt * 4),
        q = B.mp.value;
      q.x += (st.ptr.x / W + 0.5 - q.x) * k;
      q.y += (0.5 - st.ptr.y / H - q.y) * k;
    }
    const A = dim.material.uniforms.a;
    A.value += (st.dim - A.value) * Math.min(1, dt * 5);
    dim.visible = A.value > 0.01;
    {
      B.ni.value = st.night;
      if (st.nc) B.nc.value.set(st.nc[0] / W, 1 - st.nc[1] / H);
      const r = B.rg.value;
      if (rk > 0) {
        r.z += dt * (0.35 + r.z * 0.9);
        rk = Math.max(0, rk - dt * 0.55);
        r.w = rk;
      } else r.w = 0;
      snow(dt);
    }
    {
      // 有东西在动就每帧画；只剩云气在走时，四帧画一次
      const k = [B.veil.value, B.on.value, pan.c * 4, B.lb.value.w, B.ms.value, B.m.value.x, B.m.value.y, st.night, rk]
        .map((x) => x.toFixed(3))
        .join();
      if (k !== bgK || bgN <= 0) {
        pass(bg, bgT);
        bgN = 4;
      }
      bgK = k;
      bgN--;
    }
    ren.setRenderTarget(null);
    ren.clear();
    pass(blit, null);
    ren.clearDepth();
    ren.render(sh2, cam);
    ren.clearDepth();
    ren.render(sc, cam);
    ren.clearDepth();
    if (dim.visible) {
      ren.render(ds, cam);
      ren.clearDepth();
    }
    ren.render(ts, cam);
    ren.clearDepth();
    ren.render(tops, cam);
  }
  new ResizeObserver(st.size).observe(cv);
  st.size();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
  return st;
}
