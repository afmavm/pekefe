<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:n1="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
  exclude-result-prefixes="n1 cac cbc">

  <xsl:output method="html" encoding="UTF-8" indent="yes" />
  <xsl:decimal-format name="tr" decimal-separator="," grouping-separator="." />

  <xsl:template name="format-date-tr">
    <xsl:param name="dateStr" />
    <xsl:choose>
      <xsl:when test="string-length($dateStr) &gt;= 10">
        <xsl:value-of select="substring($dateStr, 9, 2)" />.<xsl:value-of select="substring($dateStr, 6, 2)" />.<xsl:value-of select="substring($dateStr, 1, 4)" />
      </xsl:when>
      <xsl:otherwise><xsl:value-of select="$dateStr" /></xsl:otherwise>
    </xsl:choose>
  </xsl:template>

  <xsl:template name="unit-name-tr">
    <xsl:param name="code" />
    <xsl:choose>
      <xsl:when test="$code='C62' or $code='NIU' or $code='EA' or $code='PCS'">Adet</xsl:when>
      <xsl:when test="$code='KGM'">Kg</xsl:when>
      <xsl:when test="$code='GRM'">Gr</xsl:when>
      <xsl:when test="$code='LTR'">Lt</xsl:when>
      <xsl:when test="$code='MLT'">Ml</xsl:when>
      <xsl:when test="$code='MTR'">Mt</xsl:when>
      <xsl:when test="$code='PK'">Paket</xsl:when>
      <xsl:when test="$code='BX'">Kutu</xsl:when>
      <xsl:when test="$code='SET'">Takım</xsl:when>
      <xsl:when test="$code='DAY'">Gün</xsl:when>
      <xsl:when test="$code='MON'">Ay</xsl:when>
      <xsl:when test="$code='HUR'">Saat</xsl:when>
      <xsl:otherwise><xsl:value-of select="$code" /></xsl:otherwise>
    </xsl:choose>
  </xsl:template>

  <xsl:template name="digit-tr">
    <xsl:param name="d" />
    <xsl:choose>
      <xsl:when test="$d='1'">Bir </xsl:when>
      <xsl:when test="$d='2'">İki </xsl:when>
      <xsl:when test="$d='3'">Üç </xsl:when>
      <xsl:when test="$d='4'">Dört </xsl:when>
      <xsl:when test="$d='5'">Beş </xsl:when>
      <xsl:when test="$d='6'">Altı </xsl:when>
      <xsl:when test="$d='7'">Yedi </xsl:when>
      <xsl:when test="$d='8'">Sekiz </xsl:when>
      <xsl:when test="$d='9'">Dokuz </xsl:when>
    </xsl:choose>
  </xsl:template>

  <xsl:template name="tens-tr">
    <xsl:param name="d" />
    <xsl:choose>
      <xsl:when test="$d='1'">On </xsl:when>
      <xsl:when test="$d='2'">Yirmi </xsl:when>
      <xsl:when test="$d='3'">Otuz </xsl:when>
      <xsl:when test="$d='4'">Kırk </xsl:when>
      <xsl:when test="$d='5'">Elli </xsl:when>
      <xsl:when test="$d='6'">Altmış </xsl:when>
      <xsl:when test="$d='7'">Yetmiş </xsl:when>
      <xsl:when test="$d='8'">Seksen </xsl:when>
      <xsl:when test="$d='9'">Doksan </xsl:when>
    </xsl:choose>
  </xsl:template>

  <xsl:template name="group3-tr">
    <xsl:param name="n" />
    <xsl:variable name="h" select="floor($n div 100)" />
    <xsl:variable name="t" select="floor(($n mod 100) div 10)" />
    <xsl:variable name="o" select="$n mod 10" />
    <xsl:if test="$h &gt; 0">
      <xsl:if test="$h &gt; 1">
        <xsl:call-template name="digit-tr"><xsl:with-param name="d" select="string($h)" /></xsl:call-template>
      </xsl:if>
      <xsl:text>Yüz </xsl:text>
    </xsl:if>
    <xsl:if test="$t &gt; 0">
      <xsl:call-template name="tens-tr"><xsl:with-param name="d" select="string($t)" /></xsl:call-template>
    </xsl:if>
    <xsl:if test="$o &gt; 0">
      <xsl:call-template name="digit-tr"><xsl:with-param name="d" select="string($o)" /></xsl:call-template>
    </xsl:if>
  </xsl:template>

  <xsl:template name="int-to-tr">
    <xsl:param name="num" />
    <xsl:choose>
      <xsl:when test="$num = 0">Sıfır </xsl:when>
      <xsl:otherwise>
        <xsl:variable name="millions" select="floor($num div 1000000) mod 1000" />
        <xsl:variable name="thousands" select="floor($num div 1000) mod 1000" />
        <xsl:variable name="ones" select="$num mod 1000" />
        <xsl:if test="$millions &gt; 0">
          <xsl:call-template name="group3-tr"><xsl:with-param name="n" select="$millions" /></xsl:call-template>
          <xsl:text>Milyon </xsl:text>
        </xsl:if>
        <xsl:if test="$thousands &gt; 0">
          <xsl:if test="$thousands &gt; 1">
            <xsl:call-template name="group3-tr"><xsl:with-param name="n" select="$thousands" /></xsl:call-template>
          </xsl:if>
          <xsl:text>Bin </xsl:text>
        </xsl:if>
        <xsl:if test="$ones &gt; 0">
          <xsl:call-template name="group3-tr"><xsl:with-param name="n" select="$ones" /></xsl:call-template>
        </xsl:if>
      </xsl:otherwise>
    </xsl:choose>
  </xsl:template>

  <xsl:template name="amount-in-words-tr">
    <xsl:param name="amount" />
    <xsl:param name="currency" />
    <xsl:if test="number($amount) &gt;= 0">
      <xsl:variable name="clean" select="number($amount)" />
      <xsl:variable name="whole" select="floor($clean)" />
      <xsl:variable name="cents" select="round(($clean - $whole) * 100)" />
      <xsl:variable name="adjWhole">
        <xsl:choose>
          <xsl:when test="$cents = 100"><xsl:value-of select="$whole + 1" /></xsl:when>
          <xsl:otherwise><xsl:value-of select="$whole" /></xsl:otherwise>
        </xsl:choose>
      </xsl:variable>
      <xsl:variable name="adjCents">
        <xsl:choose>
          <xsl:when test="$cents = 100">0</xsl:when>
          <xsl:otherwise><xsl:value-of select="$cents" /></xsl:otherwise>
        </xsl:choose>
      </xsl:variable>
      <xsl:call-template name="int-to-tr"><xsl:with-param name="num" select="number($adjWhole)" /></xsl:call-template>
      <xsl:choose>
        <xsl:when test="$currency='TRY' or $currency='TRL'">Türk Lirası</xsl:when>
        <xsl:when test="$currency='USD'">Amerikan Doları</xsl:when>
        <xsl:when test="$currency='EUR'">Euro</xsl:when>
        <xsl:when test="$currency='GBP'">İngiliz Sterlini</xsl:when>
        <xsl:otherwise><xsl:value-of select="$currency" /></xsl:otherwise>
      </xsl:choose>
      <xsl:if test="number($adjCents) &gt; 0">
        <xsl:text> </xsl:text>
        <xsl:call-template name="int-to-tr"><xsl:with-param name="num" select="number($adjCents)" /></xsl:call-template>
        <xsl:choose>
          <xsl:when test="$currency='USD' or $currency='EUR'">Sent</xsl:when>
          <xsl:when test="$currency='GBP'">Peni</xsl:when>
          <xsl:otherwise>Kuruş</xsl:otherwise>
        </xsl:choose>
      </xsl:if>
    </xsl:if>
  </xsl:template>

  <xsl:template name="render-party-block">
    <xsl:param name="partyNode" />
    <xsl:variable name="partyTitle">
      <xsl:choose>
        <xsl:when test="$partyNode/cac:PartyName/cbc:Name != ''">
          <xsl:value-of select="$partyNode/cac:PartyName/cbc:Name" />
        </xsl:when>
        <xsl:when test="$partyNode/cac:Person/cbc:FirstName != ''">
          <xsl:value-of select="$partyNode/cac:Person/cbc:FirstName" /><xsl:text> </xsl:text><xsl:value-of select="$partyNode/cac:Person/cbc:FamilyName" />
        </xsl:when>
      </xsl:choose>
    </xsl:variable>
    <div class="party-title"><xsl:value-of select="$partyTitle" /></div>
    <xsl:if test="$partyNode/cac:PartyName/cbc:Name != '' and $partyNode/cac:Person/cbc:FirstName != '' and not(contains(translate($partyNode/cac:PartyName/cbc:Name, 'abcdefghijklmnopqrstuvwxyzğüşıöç', 'ABCDEFGHIJKLMNOPQRSTUVWXYZĞÜŞİÖÇ'), translate($partyNode/cac:Person/cbc:FirstName, 'abcdefghijklmnopqrstuvwxyzğüşıöç', 'ABCDEFGHIJKLMNOPQRSTUVWXYZĞÜŞİÖÇ')))">
      <div class="party-line"><strong>Yetkili / Ad Soyad:</strong>&#160;<xsl:value-of select="$partyNode/cac:Person/cbc:FirstName" />&#160;<xsl:value-of select="$partyNode/cac:Person/cbc:FamilyName" /></div>
    </xsl:if>
    <div class="party-line">
      <xsl:value-of select="$partyNode/cac:PostalAddress/cbc:StreetName" />
      <xsl:if test="$partyNode/cac:PostalAddress/cbc:BuildingName != ''">
        &#160;<xsl:value-of select="$partyNode/cac:PostalAddress/cbc:BuildingName" />
      </xsl:if>
      <xsl:if test="$partyNode/cac:PostalAddress/cbc:BuildingNumber != ''">
        &#160;No:<xsl:value-of select="$partyNode/cac:PostalAddress/cbc:BuildingNumber" />
      </xsl:if>
    </div>
    <div class="party-line">
      <xsl:if test="$partyNode/cac:PostalAddress/cbc:CitySubdivisionName != ''">
        <xsl:value-of select="$partyNode/cac:PostalAddress/cbc:CitySubdivisionName" />
        <xsl:if test="$partyNode/cac:PostalAddress/cbc:CityName != ''"> / </xsl:if>
      </xsl:if>
      <xsl:value-of select="$partyNode/cac:PostalAddress/cbc:CityName" />
      <xsl:if test="$partyNode/cac:PostalAddress/cbc:PostalZone != ''">
        &#160;(<xsl:value-of select="$partyNode/cac:PostalAddress/cbc:PostalZone" />)
      </xsl:if>
      <xsl:if test="$partyNode/cac:PostalAddress/cac:Country/cbc:Name != ''">
        &#160;- <xsl:value-of select="$partyNode/cac:PostalAddress/cac:Country/cbc:Name" />
      </xsl:if>
    </div>
    <xsl:if test="$partyNode/cac:PartyTaxScheme/cac:TaxScheme/cbc:Name != ''">
      <div class="party-line"><strong>Vergi Dairesi:</strong>&#160;<xsl:value-of select="$partyNode/cac:PartyTaxScheme/cac:TaxScheme/cbc:Name" /></div>
    </xsl:if>
    <xsl:for-each select="$partyNode/cac:PartyIdentification">
      <xsl:if test="cbc:ID != ''">
        <div class="party-line">
          <strong>
            <xsl:choose>
              <xsl:when test="cbc:ID/@schemeID != ''"><xsl:value-of select="cbc:ID/@schemeID" /></xsl:when>
              <xsl:when test="string-length(cbc:ID) = 11">TCKN</xsl:when>
              <xsl:otherwise>VKN</xsl:otherwise>
            </xsl:choose>:
          </strong>&#160;<xsl:value-of select="cbc:ID" />
        </div>
      </xsl:if>
    </xsl:for-each>
    <xsl:if test="$partyNode/cbc:WebsiteURI != ''">
      <div class="party-line"><strong>Web Sitesi:</strong>&#160;<xsl:value-of select="$partyNode/cbc:WebsiteURI" /></div>
    </xsl:if>
    <xsl:if test="$partyNode/cac:Contact/cbc:Telephone != ''">
      <div class="party-line"><strong>Tel:</strong>&#160;<xsl:value-of select="$partyNode/cac:Contact/cbc:Telephone" />
        <xsl:if test="$partyNode/cac:Contact/cbc:Telefax != ''">
          &#160;&#183;&#160;<strong>Faks:</strong>&#160;<xsl:value-of select="$partyNode/cac:Contact/cbc:Telefax" />
        </xsl:if>
      </div>
    </xsl:if>
    <xsl:if test="$partyNode/cac:Contact/cbc:ElectronicMail != ''">
      <div class="party-line"><strong>E-Posta:</strong>&#160;<xsl:value-of select="$partyNode/cac:Contact/cbc:ElectronicMail" /></div>
    </xsl:if>
  </xsl:template>

  <xsl:template match="/">
    <xsl:for-each select="*[local-name()='Invoice']">
      <html lang="tr">
        <head>
          <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
          <title>PEKEFE e-Arşiv Fatura - <xsl:value-of select="cbc:ID" /></title>
          <script type="text/javascript">

					var QRCode;!function(){function a(a){this.mode=c.MODE_8BIT_BYTE,this.data=a,this.parsedData=[];for(var b=[],d=0,e=this.data.length;e&gt;d;d++){var f=this.data.charCodeAt(d);f&gt;65536?(b[0]=240|(1835008&amp;f)&gt;&gt;&gt;18,b[1]=128|(258048&amp;f)&gt;&gt;&gt;12,b[2]=128|(4032&amp;f)&gt;&gt;&gt;6,b[3]=128|63&amp;f):f&gt;2048?(b[0]=224|(61440&amp;f)&gt;&gt;&gt;12,b[1]=128|(4032&amp;f)&gt;&gt;&gt;6,b[2]=128|63&amp;f):f&gt;128?(b[0]=192|(1984&amp;f)&gt;&gt;&gt;6,b[1]=128|63&amp;f):b[0]=f,this.parsedData=this.parsedData.concat(b)}this.parsedData.length!=this.data.length&amp;&amp;(this.parsedData.unshift(191),this.parsedData.unshift(187),this.parsedData.unshift(239))}function b(a,b){this.typeNumber=a,this.errorCorrectLevel=b,this.modules=null,this.moduleCount=0,this.dataCache=null,this.dataList=[]}function i(a,b){if(void 0==a.length)throw new Error(a.length+"/"+b);for(var c=0;c&lt;a.length&amp;&amp;0==a[c];)c++;this.num=new Array(a.length-c+b);for(var d=0;d&lt;a.length-c;d++)this.num[d]=a[d+c]}function j(a,b){this.totalCount=a,this.dataCount=b}function k(){this.buffer=[],this.length=0}function m(){return"undefined"!=typeof CanvasRenderingContext2D}function n(){var a=!1,b=navigator.userAgent;return/android/i.test(b)&amp;&amp;(a=!0,aMat=b.toString().match(/android ([0-9]\.[0-9])/i),aMat&amp;&amp;aMat[1]&amp;&amp;(a=parseFloat(aMat[1]))),a}function r(a,b){for(var c=1,e=s(a),f=0,g=l.length;g&gt;=f;f++){var h=0;switch(b){case d.L:h=l[f][0];break;case d.M:h=l[f][1];break;case d.Q:h=l[f][2];break;case d.H:h=l[f][3]}if(h&gt;=e)break;c++}if(c&gt;l.length)throw new Error("Too long data");return c}function s(a){var b=encodeURI(a).toString().replace(/\%[0-9a-fA-F]{2}/g,"a");return b.length+(b.length!=a?3:0)}a.prototype={getLength:function(){return this.parsedData.length},write:function(a){for(var b=0,c=this.parsedData.length;c&gt;b;b++)a.put(this.parsedData[b],8)}},b.prototype={addData:function(b){var c=new a(b);this.dataList.push(c),this.dataCache=null},isDark:function(a,b){if(0&gt;a||this.moduleCount&lt;=a||0&gt;b||this.moduleCount&lt;=b)throw new Error(a+","+b);return this.modules[a][b]},getModuleCount:function(){return this.moduleCount},make:function(){this.makeImpl(!1,this.getBestMaskPattern())},makeImpl:function(a,c){this.moduleCount=4*this.typeNumber+17,this.modules=new Array(this.moduleCount);for(var d=0;d&lt;this.moduleCount;d++){this.modules[d]=new Array(this.moduleCount);for(var e=0;e&lt;this.moduleCount;e++)this.modules[d][e]=null}this.setupPositionProbePattern(0,0),this.setupPositionProbePattern(this.moduleCount-7,0),this.setupPositionProbePattern(0,this.moduleCount-7),this.setupPositionAdjustPattern(),this.setupTimingPattern(),this.setupTypeInfo(a,c),this.typeNumber&gt;=7&amp;&amp;this.setupTypeNumber(a),null==this.dataCache&amp;&amp;(this.dataCache=b.createData(this.typeNumber,this.errorCorrectLevel,this.dataList)),this.mapData(this.dataCache,c)},setupPositionProbePattern:function(a,b){for(var c=-1;7&gt;=c;c++)if(!(-1&gt;=a+c||this.moduleCount&lt;=a+c))for(var d=-1;7&gt;=d;d++)-1&gt;=b+d||this.moduleCount&lt;=b+d||(this.modules[a+c][b+d]=c&gt;=0&amp;&amp;6&gt;=c&amp;&amp;(0==d||6==d)||d&gt;=0&amp;&amp;6&gt;=d&amp;&amp;(0==c||6==c)||c&gt;=2&amp;&amp;4&gt;=c&amp;&amp;d&gt;=2&amp;&amp;4&gt;=d?!0:!1)},getBestMaskPattern:function(){for(var a=0,b=0,c=0;8&gt;c;c++){this.makeImpl(!0,c);var d=f.getLostPoint(this);(0==c||a&gt;d)&amp;&amp;(a=d,b=c)}return b},createMovieClip:function(a,b,c){var d=a.createEmptyMovieClip(b,c),e=1;this.make();for(var f=0;f&lt;this.modules.length;f++)for(var g=f*e,h=0;h&lt;this.modules[f].length;h++){var i=h*e,j=this.modules[f][h];j&amp;&amp;(d.beginFill(0,100),d.moveTo(i,g),d.lineTo(i+e,g),d.lineTo(i+e,g+e),d.lineTo(i,g+e),d.endFill())}return d},setupTimingPattern:function(){for(var a=8;a&lt;this.moduleCount-8;a++)null==this.modules[a][6]&amp;&amp;(this.modules[a][6]=0==a%2);for(var b=8;b&lt;this.moduleCount-8;b++)null==this.modules[6][b]&amp;&amp;(this.modules[6][b]=0==b%2)},setupPositionAdjustPattern:function(){for(var a=f.getPatternPosition(this.typeNumber),b=0;b&lt;a.length;b++)for(var c=0;c&lt;a.length;c++){var d=a[b],e=a[c];if(null==this.modules[d][e])for(var g=-2;2&gt;=g;g++)for(var h=-2;2&gt;=h;h++)this.modules[d+g][e+h]=-2==g||2==g||-2==h||2==h||0==g&amp;&amp;0==h?!0:!1}},setupTypeNumber:function(a){for(var b=f.getBCHTypeNumber(this.typeNumber),c=0;18&gt;c;c++){var d=!a&amp;&amp;1==(1&amp;b&gt;&gt;c);this.modules[Math.floor(c/3)][c%3+this.moduleCount-8-3]=d}for(var c=0;18&gt;c;c++){var d=!a&amp;&amp;1==(1&amp;b&gt;&gt;c);this.modules[c%3+this.moduleCount-8-3][Math.floor(c/3)]=d}},setupTypeInfo:function(a,b){for(var c=this.errorCorrectLevel&lt;&lt;3|b,d=f.getBCHTypeInfo(c),e=0;15&gt;e;e++){var g=!a&amp;&amp;1==(1&amp;d&gt;&gt;e);6&gt;e?this.modules[e][8]=g:8&gt;e?this.modules[e+1][8]=g:this.modules[this.moduleCount-15+e][8]=g}for(var e=0;15&gt;e;e++){var g=!a&amp;&amp;1==(1&amp;d&gt;&gt;e);8&gt;e?this.modules[8][this.moduleCount-e-1]=g:9&gt;e?this.modules[8][15-e-1+1]=g:this.modules[8][15-e-1]=g}this.modules[this.moduleCount-8][8]=!a},mapData:function(a,b){for(var c=-1,d=this.moduleCount-1,e=7,g=0,h=this.moduleCount-1;h&gt;0;h-=2)for(6==h&amp;&amp;h--;;){for(var i=0;2&gt;i;i++)if(null==this.modules[d][h-i]){var j=!1;g&lt;a.length&amp;&amp;(j=1==(1&amp;a[g]&gt;&gt;&gt;e));var k=f.getMask(b,d,h-i);k&amp;&amp;(j=!j),this.modules[d][h-i]=j,e--,-1==e&amp;&amp;(g++,e=7)}if(d+=c,0&gt;d||this.moduleCount&lt;=d){d-=c,c=-c;break}}}},b.PAD0=236,b.PAD1=17,b.createData=function(a,c,d){for(var e=j.getRSBlocks(a,c),g=new k,h=0;h&lt;d.length;h++){var i=d[h];g.put(i.mode,4),g.put(i.getLength(),f.getLengthInBits(i.mode,a)),i.write(g)}for(var l=0,h=0;h&lt;e.length;h++)l+=e[h].dataCount;if(g.getLengthInBits()&gt;8*l)throw new Error("code length overflow. ("+g.getLengthInBits()+"&gt;"+8*l+")");for(g.getLengthInBits()+4&lt;=8*l&amp;&amp;g.put(0,4);0!=g.getLengthInBits()%8;)g.putBit(!1);for(;;){if(g.getLengthInBits()&gt;=8*l)break;if(g.put(b.PAD0,8),g.getLengthInBits()&gt;=8*l)break;g.put(b.PAD1,8)}return b.createBytes(g,e)},b.createBytes=function(a,b){for(var c=0,d=0,e=0,g=new Array(b.length),h=new Array(b.length),j=0;j&lt;b.length;j++){var k=b[j].dataCount,l=b[j].totalCount-k;d=Math.max(d,k),e=Math.max(e,l),g[j]=new Array(k);for(var m=0;m&lt;g[j].length;m++)g[j][m]=255&amp;a.buffer[m+c];c+=k;var n=f.getErrorCorrectPolynomial(l),o=new i(g[j],n.getLength()-1),p=o.mod(n);h[j]=new Array(n.getLength()-1);for(var m=0;m&lt;h[j].length;m++){var q=m+p.getLength()-h[j].length;h[j][m]=q&gt;=0?p.get(q):0}}for(var r=0,m=0;m&lt;b.length;m++)r+=b[m].totalCount;for(var s=new Array(r),t=0,m=0;d&gt;m;m++)for(var j=0;j&lt;b.length;j++)m&lt;g[j].length&amp;&amp;(s[t++]=g[j][m]);for(var m=0;e&gt;m;m++)for(var j=0;j&lt;b.length;j++)m&lt;h[j].length&amp;&amp;(s[t++]=h[j][m]);return s};for(var c={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},d={L:1,M:0,Q:3,H:2},e={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},f={PATTERN_POSITION_TABLE:[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],G15:1335,G18:7973,G15_MASK:21522,getBCHTypeInfo:function(a){for(var b=a&lt;&lt;10;f.getBCHDigit(b)-f.getBCHDigit(f.G15)&gt;=0;)b^=f.G15&lt;&lt;f.getBCHDigit(b)-f.getBCHDigit(f.G15);return(a&lt;&lt;10|b)^f.G15_MASK},getBCHTypeNumber:function(a){for(var b=a&lt;&lt;12;f.getBCHDigit(b)-f.getBCHDigit(f.G18)&gt;=0;)b^=f.G18&lt;&lt;f.getBCHDigit(b)-f.getBCHDigit(f.G18);return a&lt;&lt;12|b},getBCHDigit:function(a){for(var b=0;0!=a;)b++,a&gt;&gt;&gt;=1;return b},getPatternPosition:function(a){return f.PATTERN_POSITION_TABLE[a-1]},getMask:function(a,b,c){switch(a){case e.PATTERN000:return 0==(b+c)%2;case e.PATTERN001:return 0==b%2;case e.PATTERN010:return 0==c%3;case e.PATTERN011:return 0==(b+c)%3;case e.PATTERN100:return 0==(Math.floor(b/2)+Math.floor(c/3))%2;case e.PATTERN101:return 0==b*c%2+b*c%3;case e.PATTERN110:return 0==(b*c%2+b*c%3)%2;case e.PATTERN111:return 0==(b*c%3+(b+c)%2)%2;default:throw new Error("bad maskPattern:"+a)}},getErrorCorrectPolynomial:function(a){for(var b=new i([1],0),c=0;a&gt;c;c++)b=b.multiply(new i([1,g.gexp(c)],0));return b},getLengthInBits:function(a,b){if(b&gt;=1&amp;&amp;10&gt;b)switch(a){case c.MODE_NUMBER:return 10;case c.MODE_ALPHA_NUM:return 9;case c.MODE_8BIT_BYTE:return 8;case c.MODE_KANJI:return 8;default:throw new Error("mode:"+a)}else if(27&gt;b)switch(a){case c.MODE_NUMBER:return 12;case c.MODE_ALPHA_NUM:return 11;case c.MODE_8BIT_BYTE:return 16;case c.MODE_KANJI:return 10;default:throw new Error("mode:"+a)}else{if(!(41&gt;b))throw new Error("type:"+b);switch(a){case c.MODE_NUMBER:return 14;case c.MODE_ALPHA_NUM:return 13;case c.MODE_8BIT_BYTE:return 16;case c.MODE_KANJI:return 12;default:throw new Error("mode:"+a)}}},getLostPoint:function(a){for(var b=a.getModuleCount(),c=0,d=0;b&gt;d;d++)for(var e=0;b&gt;e;e++){for(var f=0,g=a.isDark(d,e),h=-1;1&gt;=h;h++)if(!(0&gt;d+h||d+h&gt;=b))for(var i=-1;1&gt;=i;i++)0&gt;e+i||e+i&gt;=b||(0!=h||0!=i)&amp;&amp;g==a.isDark(d+h,e+i)&amp;&amp;f++;f&gt;5&amp;&amp;(c+=3+f-5)}for(var d=0;b-1&gt;d;d++)for(var e=0;b-1&gt;e;e++){var j=0;a.isDark(d,e)&amp;&amp;j++,a.isDark(d+1,e)&amp;&amp;j++,a.isDark(d,e+1)&amp;&amp;j++,a.isDark(d+1,e+1)&amp;&amp;j++,(0==j||4==j)&amp;&amp;(c+=3)}for(var d=0;b&gt;d;d++)for(var e=0;b-6&gt;e;e++)a.isDark(d,e)&amp;&amp;!a.isDark(d,e+1)&amp;&amp;a.isDark(d,e+2)&amp;&amp;a.isDark(d,e+3)&amp;&amp;a.isDark(d,e+4)&amp;&amp;!a.isDark(d,e+5)&amp;&amp;a.isDark(d,e+6)&amp;&amp;(c+=40);for(var e=0;b&gt;e;e++)for(var d=0;b-6&gt;d;d++)a.isDark(d,e)&amp;&amp;!a.isDark(d+1,e)&amp;&amp;a.isDark(d+2,e)&amp;&amp;a.isDark(d+3,e)&amp;&amp;a.isDark(d+4,e)&amp;&amp;!a.isDark(d+5,e)&amp;&amp;a.isDark(d+6,e)&amp;&amp;(c+=40);for(var k=0,e=0;b&gt;e;e++)for(var d=0;b&gt;d;d++)a.isDark(d,e)&amp;&amp;k++;var l=Math.abs(100*k/b/b-50)/5;return c+=10*l}},g={glog:function(a){if(1&gt;a)throw new Error("glog("+a+")");return g.LOG_TABLE[a]},gexp:function(a){for(;0&gt;a;)a+=255;for(;a&gt;=256;)a-=255;return g.EXP_TABLE[a]},EXP_TABLE:new Array(256),LOG_TABLE:new Array(256)},h=0;8&gt;h;h++)g.EXP_TABLE[h]=1&lt;&lt;h;for(var h=8;256&gt;h;h++)g.EXP_TABLE[h]=g.EXP_TABLE[h-4]^g.EXP_TABLE[h-5]^g.EXP_TABLE[h-6]^g.EXP_TABLE[h-8];for(var h=0;255&gt;h;h++)g.LOG_TABLE[g.EXP_TABLE[h]]=h;i.prototype={get:function(a){return this.num[a]},getLength:function(){return this.num.length},multiply:function(a){for(var b=new Array(this.getLength()+a.getLength()-1),c=0;c&lt;this.getLength();c++)for(var d=0;d&lt;a.getLength();d++)b[c+d]^=g.gexp(g.glog(this.get(c))+g.glog(a.get(d)));return new i(b,0)},mod:function(a){if(this.getLength()-a.getLength()&lt;0)return this;for(var b=g.glog(this.get(0))-g.glog(a.get(0)),c=new Array(this.getLength()),d=0;d&lt;this.getLength();d++)c[d]=this.get(d);for(var d=0;d&lt;a.getLength();d++)c[d]^=g.gexp(g.glog(a.get(d))+b);return new i(c,0).mod(a)}},j.RS_BLOCK_TABLE=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],j.getRSBlocks=function(a,b){var c=j.getRsBlockTable(a,b);if(void 0==c)throw new Error("bad rs block @ typeNumber:"+a+"/errorCorrectLevel:"+b);for(var d=c.length/3,e=[],f=0;d&gt;f;f++)for(var g=c[3*f+0],h=c[3*f+1],i=c[3*f+2],k=0;g&gt;k;k++)e.push(new j(h,i));return e},j.getRsBlockTable=function(a,b){switch(b){case d.L:return j.RS_BLOCK_TABLE[4*(a-1)+0];case d.M:return j.RS_BLOCK_TABLE[4*(a-1)+1];case d.Q:return j.RS_BLOCK_TABLE[4*(a-1)+2];case d.H:return j.RS_BLOCK_TABLE[4*(a-1)+3];default:return void 0}},k.prototype={get:function(a){var b=Math.floor(a/8);return 1==(1&amp;this.buffer[b]&gt;&gt;&gt;7-a%8)},put:function(a,b){for(var c=0;b&gt;c;c++)this.putBit(1==(1&amp;a&gt;&gt;&gt;b-c-1))},getLengthInBits:function(){return this.length},putBit:function(a){var b=Math.floor(this.length/8);this.buffer.length&lt;=b&amp;&amp;this.buffer.push(0),a&amp;&amp;(this.buffer[b]|=128&gt;&gt;&gt;this.length%8),this.length++}};var l=[[17,14,11,7],[32,26,20,14],[53,42,32,24],[78,62,46,34],[106,84,60,44],[134,106,74,58],[154,122,86,64],[192,152,108,84],[230,180,130,98],[271,213,151,119],[321,251,177,137],[367,287,203,155],[425,331,241,177],[458,362,258,194],[520,412,292,220],[586,450,322,250],[644,504,364,280],[718,560,394,310],[792,624,442,338],[858,666,482,382],[929,711,509,403],[1003,779,565,439],[1091,857,611,461],[1171,911,661,511],[1273,997,715,535],[1367,1059,751,593],[1465,1125,805,625],[1528,1190,868,658],[1628,1264,908,698],[1732,1370,982,742],[1840,1452,1030,790],[1952,1538,1112,842],[2068,1628,1168,898],[2188,1722,1228,958],[2303,1809,1283,983],[2431,1911,1351,1051],[2563,1989,1423,1093],[2699,2099,1499,1139],[2809,2213,1579,1219],[2953,2331,1663,1273]],o=function(){var a=function(a,b){this._el=a,this._htOption=b};return a.prototype.draw=function(a){function g(a,b){var c=document.createElementNS("http://www.w3.org/2000/svg",a);for(var d in b)b.hasOwnProperty(d)&amp;&amp;c.setAttribute(d,b[d]);return c}var b=this._htOption,c=this._el,d=a.getModuleCount();Math.floor(b.width/d),Math.floor(b.height/d),this.clear();var h=g("svg",{viewBox:"0 0 "+String(d)+" "+String(d),width:"100%",height:"100%",fill:b.colorLight});h.setAttributeNS("http://www.w3.org/2000/xmlns/","xmlns:xlink","http://www.w3.org/1999/xlink"),c.appendChild(h),h.appendChild(g("rect",{fill:b.colorDark,width:"1",height:"1",id:"template"}));for(var i=0;d&gt;i;i++)for(var j=0;d&gt;j;j++)if(a.isDark(i,j)){var k=g("use",{x:String(i),y:String(j)});k.setAttributeNS("http://www.w3.org/1999/xlink","href","#template"),h.appendChild(k)}},a.prototype.clear=function(){for(;this._el.hasChildNodes();)this._el.removeChild(this._el.lastChild)},a}(),p="svg"===document.documentElement.tagName.toLowerCase(),q=p?o:m()?function(){function a(){this._elImage.src=this._elCanvas.toDataURL("image/png"),this._elImage.style.display="block",this._elCanvas.style.display="none"}function d(a,b){var c=this;if(c._fFail=b,c._fSuccess=a,null===c._bSupportDataURI){var d=document.createElement("img"),e=function(){c._bSupportDataURI=!1,c._fFail&amp;&amp;_fFail.call(c)},f=function(){c._bSupportDataURI=!0,c._fSuccess&amp;&amp;c._fSuccess.call(c)};return d.onabort=e,d.onerror=e,d.onload=f,d.src="data:image/gif;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12P4//8/w38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==",void 0}c._bSupportDataURI===!0&amp;&amp;c._fSuccess?c._fSuccess.call(c):c._bSupportDataURI===!1&amp;&amp;c._fFail&amp;&amp;c._fFail.call(c)}if(this._android&amp;&amp;this._android&lt;=2.1){var b=1/window.devicePixelRatio,c=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(a,d,e,f,g,h,i,j){if("nodeName"in a&amp;&amp;/img/i.test(a.nodeName))for(var l=arguments.length-1;l&gt;=1;l--)arguments[l]=arguments[l]*b;else"undefined"==typeof j&amp;&amp;(arguments[1]*=b,arguments[2]*=b,arguments[3]*=b,arguments[4]*=b);c.apply(this,arguments)}}var e=function(a,b){this._bIsPainted=!1,this._android=n(),this._htOption=b,this._elCanvas=document.createElement("canvas"),this._elCanvas.width=b.width,this._elCanvas.height=b.height,a.appendChild(this._elCanvas),this._el=a,this._oContext=this._elCanvas.getContext("2d"),this._bIsPainted=!1,this._elImage=document.createElement("img"),this._elImage.style.display="none",this._el.appendChild(this._elImage),this._bSupportDataURI=null};return e.prototype.draw=function(a){var b=this._elImage,c=this._oContext,d=this._htOption,e=a.getModuleCount(),f=d.width/e,g=d.height/e,h=Math.round(f),i=Math.round(g);b.style.display="none",this.clear();for(var j=0;e&gt;j;j++)for(var k=0;e&gt;k;k++){var l=a.isDark(j,k),m=k*f,n=j*g;c.strokeStyle=l?d.colorDark:d.colorLight,c.lineWidth=1,c.fillStyle=l?d.colorDark:d.colorLight,c.fillRect(m,n,f,g),c.strokeRect(Math.floor(m)+.5,Math.floor(n)+.5,h,i),c.strokeRect(Math.ceil(m)-.5,Math.ceil(n)-.5,h,i)}this._bIsPainted=!0},e.prototype.makeImage=function(){this._bIsPainted&amp;&amp;d.call(this,a)},e.prototype.isPainted=function(){return this._bIsPainted},e.prototype.clear=function(){this._oContext.clearRect(0,0,this._elCanvas.width,this._elCanvas.height),this._bIsPainted=!1},e.prototype.round=function(a){return a?Math.floor(1e3*a)/1e3:a},e}():function(){var a=function(a,b){this._el=a,this._htOption=b};return a.prototype.draw=function(a){for(var b=this._htOption,c=this._el,d=a.getModuleCount(),e=Math.floor(b.width/d),f=Math.floor(b.height/d),g=['&lt;table style="border:0;border-collapse:collapse;"&gt;'],h=0;d&gt;h;h++){g.push("&lt;tr&gt;");for(var i=0;d&gt;i;i++)g.push('&lt;td style="border:0;border-collapse:collapse;padding:0;margin:0;width:'+e+"px;height:"+f+"px;background-color:"+(a.isDark(h,i)?b.colorDark:b.colorLight)+';"&gt;&lt;/td&gt;');g.push("&lt;/tr&gt;")}g.push("&lt;/table&gt;"),c.innerHTML=g.join("");var j=c.childNodes[0],k=(b.width-j.offsetWidth)/2,l=(b.height-j.offsetHeight)/2;k&gt;0&amp;&amp;l&gt;0&amp;&amp;(j.style.margin=l+"px "+k+"px")},a.prototype.clear=function(){this._el.innerHTML=""},a}();QRCode=function(a,b){if(this._htOption={width:256,height:256,typeNumber:4,colorDark:"#000000",colorLight:"#ffffff",correctLevel:d.H},"string"==typeof b&amp;&amp;(b={text:b}),b)for(var c in b)this._htOption[c]=b[c];"string"==typeof a&amp;&amp;(a=document.getElementById(a)),this._android=n(),this._el=a,this._oQRCode=null,this._oDrawing=new q(this._el,this._htOption),this._htOption.text&amp;&amp;this.makeCode(this._htOption.text)},QRCode.prototype.makeCode=function(a){this._oQRCode=new b(r(a,this._htOption.correctLevel),this._htOption.correctLevel),this._oQRCode.addData(a),this._oQRCode.make(),this._el.title=a,this._oDrawing.draw(this._oQRCode),this.makeImage()},QRCode.prototype.makeImage=function(){"function"==typeof this._oDrawing.makeImage&amp;&amp;(!this._android||this._android&gt;=3)&amp;&amp;this._oDrawing.makeImage()},QRCode.prototype.clear=function(){this._oDrawing.clear()},QRCode.CorrectLevel=d}();
          </script>
          <style type="text/css">
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #2c1e1a;
              background: #ffffff;
              font-size: 10px;
              line-height: 1.4;
              padding: 12px;
            }
            .sheet {
              max-width: 820px;
              margin: 0 auto;
              border: 1.5px solid #d9cbb8;
              background: #ffffff;
            }
            .top-ribbon {
              height: 6px;
              background: #6b1d2f;
              border-bottom: 2px solid #c5a059;
            }
            .pad { padding: 14px 18px; }
            .w-full { width: 100%; border-collapse: collapse; }
            .gib-header {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 10px;
              background: #faf6ef;
              border: 1px solid #e4d8c8;
            }
            .gib-header > tbody > tr > td { padding: 12px; vertical-align: top; }
            .logo-row {
              border-bottom: 2px solid #6b1d2f;
              padding-bottom: 8px;
              margin-bottom: 8px;
            }
            .brand-name {
              font-family: Georgia, "Times New Roman", serif;
              font-size: 15px;
              font-weight: bold;
              color: #6b1d2f;
              letter-spacing: 0.4px;
            }
            .brand-sub {
              font-size: 7.5px;
              text-transform: uppercase;
              letter-spacing: 0.8px;
              color: #9b7634;
              font-weight: bold;
            }
            .party-title {
              font-size: 11px;
              font-weight: bold;
              color: #1f1411;
              margin-bottom: 3px;
            }
            .party-line {
              font-size: 9.5px;
              color: #3f312b;
              line-height: 1.42;
            }
            .gib-center {
              text-align: center;
              vertical-align: middle !important;
              border-left: 1px solid #eadfd0;
              border-right: 1px solid #eadfd0;
              background: #ffffff;
            }
            .doc-title-pill {
              display: inline-block;
              margin-top: 6px;
              background: #6b1d2f;
              color: #faf6ef;
              padding: 4px 10px;
              font-family: Georgia, "Times New Roman", serif;
              font-size: 10.5px;
              font-weight: bold;
              letter-spacing: 0.6px;
              border-bottom: 2px solid #c5a059;
              white-space: nowrap;
            }
            .qr-box {
              display: block;
              width: 92px;
              height: 92px;
              border: 1px solid #d9cbb8;
              background: #ffffff;
              padding: 4px;
              margin: 0 auto 8px auto;
              overflow: hidden;
            }
            .qr-box img, .qr-box canvas, .qr-box table {
              display: block !important;
              width: 82px !important;
              height: 82px !important;
              max-width: 82px !important;
              max-height: 82px !important;
              margin: 0 auto !important;
            }
            .meta-box {
              width: 100%;
              border-collapse: collapse;
              background: #ffffff;
              border: 1px solid #d9cbb8;
            }
            .meta-box td {
              padding: 3px 6px;
              border-bottom: 1px solid #eee5d8;
              font-size: 9px;
              white-space: nowrap;
            }
            .meta-box td.lbl {
              color: #5c4a42;
              font-weight: bold;
              text-align: left;
              background: #fdfaf5;
              width: 44%;
            }
            .meta-box td.val {
              color: #1f1411;
              font-weight: bold;
              text-align: right;
            }
            .ettn-strip {
              background: #fdfaf5;
              border: 1px solid #e4d8c8;
              border-left: 3.5px solid #c5a059;
              padding: 5px 10px;
              font-size: 9.5px;
              font-family: "Courier New", monospace;
              color: #3f312b;
              margin-bottom: 10px;
            }
            .party-table {
              width: 100%;
              border-collapse: separate;
              border-spacing: 0;
              margin-bottom: 11px;
            }
            .party-card {
              width: 49%;
              vertical-align: top;
              border: 1px solid #d9cbb8;
              border-top: 2.5px solid #6b1d2f;
              padding: 9px 11px;
              background: #ffffff;
            }
            .party-gap { width: 2%; }
            .card-head {
              font-size: 9px;
              font-weight: bold;
              text-transform: uppercase;
              letter-spacing: 0.9px;
              color: #6b1d2f;
              border-bottom: 1px solid #eadfd0;
              padding-bottom: 3px;
              margin-bottom: 6px;
            }
            .items-tbl {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
              border: 1px solid #d9cbb8;
            }
            .items-tbl thead th {
              background: #6b1d2f;
              color: #faf6ef;
              font-size: 9px;
              font-weight: bold;
              padding: 6px 5px;
              text-align: left;
              border-right: 1px solid #842b3f;
              border-bottom: 2px solid #c5a059;
            }
            .items-tbl thead th.num { text-align: right; }
            .items-tbl thead th.ctr { text-align: center; }
            .items-tbl tbody td {
              padding: 6px 5px;
              border-bottom: 1px solid #eadfd0;
              border-right: 1px solid #f0e8dc;
              font-size: 9.5px;
              vertical-align: top;
            }
            .items-tbl tbody tr:nth-child(even) td { background: #fcf9f3; }
            .items-tbl tbody td.num { text-align: right; white-space: nowrap; }
            .items-tbl tbody td.ctr { text-align: center; }
            .totals-tbl {
              width: 100%;
              border-collapse: collapse;
              border: 1px solid #d9cbb8;
            }
            .totals-tbl td {
              padding: 4.5px 8px;
              border-bottom: 1px solid #eee5d8;
              font-size: 9.5px;
            }
            .totals-tbl td.lbl {
              color: #4f3e36;
              font-weight: bold;
              background: #fdfaf5;
              border-right: 1px solid #eee5d8;
            }
            .totals-tbl td.val {
              text-align: right;
              font-weight: bold;
              color: #1f1411;
              white-space: nowrap;
            }
            .totals-tbl tr.grand td {
              background: #6b1d2f;
              color: #ffffff;
              font-size: 11px;
              border-top: 2px solid #c5a059;
            }
            .yalniz-box {
              border: 1px solid #d9cbb8;
              border-left: 3px solid #6b1d2f;
              background: #fdfaf5;
              padding: 7px 10px;
              font-size: 9.5px;
              color: #1f1411;
              margin-bottom: 8px;
            }
            .notes-box {
              border: 1px solid #e4d8c8;
              background: #faf6ef;
              padding: 8px 10px;
              font-size: 9px;
              color: #3f312b;
              line-height: 1.48;
            }
            .sig-box {
              border: 1px solid #d9cbb8;
              padding: 9px 10px;
              height: 68px;
              vertical-align: top;
              background: #fdfaf5;
            }
            .footer-line {
              margin-top: 12px;
              padding-top: 7px;
              border-top: 1px solid #e4d8c8;
              text-align: center;
              font-size: 8.2px;
              color: #7c6b62;
            }
            @media print {
              body { padding: 0; }
              .sheet { border: none; max-width: 100%; }
              @page { margin: 8mm; }
            }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="top-ribbon">&#160;</div>
            <div class="pad">
              <table class="gib-header">
                <tr>
                  <td style="width: 44%;">

                      <div class="logo-row">
                        <table style="width: 100%; border-collapse: collapse;">
                          <tr>
                            <td style="width: 72px; vertical-align: middle; padding-right: 10px;">
                              <xsl:choose>
                                <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentType='LOGO' or cbc:ID='LOGO']/cac:Attachment/cbc:EmbeddedDocumentBinaryObject">
                                  <img alt="Firma Logosu" style="max-height: 62px; max-width: 72px; display: block;">
                                    <xsl:attribute name="src">data:<xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentType='LOGO' or cbc:ID='LOGO']/cac:Attachment/cbc:EmbeddedDocumentBinaryObject/@mimeCode" />;base64,<xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentType='LOGO' or cbc:ID='LOGO']/cac:Attachment/cbc:EmbeddedDocumentBinaryObject" /></xsl:attribute>
                                  </img>
                                </xsl:when>
                                <xsl:otherwise>
                                  <img alt="PEKEFE Logo" style="height: 60px; width: auto; display: block;" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAADPCAMAAAD8p6zYAAADAFBMVEVMaXH89Ov67dn68+v79Ov78OT88N+sgHfTxaL88OKbSgWqWQT89/D7+PP17uXq28H79Ov/9t717+r8+fT49O/y49HfyLP369v///v+9eD99OHn0rn9+OyxLyz88uJXRDNjUUD99eSfKRTizr5VPSP78N7///rYvbLSuajm1MZwWULSr6TFPzmWgnN8ZFfPoZXTq1fHs6X//ut1Yk5sU0V8aFjp18SGcGRgQDSXekHQjoa1jYPLYFvRhX/IVU24RUGwdDqCbFflwnylNzO3Yl6SfWm8eG3Mc26llH2aeG6MeGiqmIvZwLDTwK6gjX2ykYO9qpazUEzt28nnypXWfWrWopLAomDKqH3Na16yn46qmYm4UEzu28rQsm9rVUSwe1V7MyzalY66jV+cQCKtQT3gzbVNRD+MS0X77bg6MizLnXWpWlYBAQEICAgHBQMLCwu0AgEQDw2+AgGvAgENCgURERHJAgHFAgG7AgG4AgEWFhXBAgEoKCcsKysjIyOoAwEfHx85OTkaGhrNAgE1NDMfAgFLBAIwLy/359Ht2cChAwHw3sZoAwL+2lJeBAJVBQOlTAOMAwGaAwJ/AwL148rq1bkjFQuTAgF3AwGGAwJwAwLnz7H97tKQSAagVQi4bAfRAwIsHxMaDwiyYwXjy6f72FrQrYE5KxzSm0PUsIXfxKDPjzfJiCfbo0q+JBqyGQ+9dA6uayJLMRj/5GLhrVbDfRn00XrSggj61U3CFQ/yy27UtYx1OwylZBO/iDc/BAPHeAfsw2VDJA796JKSWBbXuZHpuV5iOg+GQAjclQvZBAM2HQn63YD++bhZIBPENiItDQOjGgvJJwjcvpiaZCH+9KYYAwH6rAjMp3tuIhPfjUzuvDfzngW4eSqGTBXOTif93yTskAavdyT8zhOHHw7lrzBmUCvBfS71ykLSZDR2Ux3hpCCDZzXXdz9FOSzxCgTFlULigwfRmiLmol/zvRP46KOqjkq/YizPJx/v05KvPRe1TyDeuGOedCvqrnLUj3TXLtkfAAAA73RSTlMAV/5JUGFzAQNq/v5BEDBwOP0bByT9eIRg6dSAi/ye/Pyv/qD9xXNNmF39afu+wIb+t/f62t2tn+r/n4Dcv/f2/fv97sP5pNH8eN2jy/ndWPfQ7LP9yv62+t7A5sr+6+f58tb959jF2sLk2p7//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////u8k0MsAAAAJcEhZcwAAA+gAAAPoAbV7UmsAACAASURBVHja3Z0HQFPX/vgTNgiRJXvvrSy34t7bah2trZ3/12aShBGmiICIUEBBHCCoDS2SSEQtyhBKBYtltNQWrdgqYsVRq63b9v/9nnsTgm3frwPea98RQxKSe8/nfOcZ91wGY+iLnp4u9cScZTzcdvT/Uy+jbW29WSwjPfJ3XdUn/8GFMOiaGWu5/r/XHx6dduZDKJ9//gkpn3/+4Ydnjh6vn/bWiuW2w1l6A1rnH1l0sfJ6xsOXv/fT3VOnjtcfp3k/p3A/+fzHHxG5/lRlefm5c28tH84yI4L+ZzKTeht5jn9l1bVr127ePXp02ocE98cXT1AC/uRHQEdkgD5eX37z4sVrk2dM8DT6ZyLrgYLqmo8J6crteXSzsv740anS4paZH5758IRUmue4GXDnFN/6keIdp3jxzPGjR+vP3X/UkePy2ixPM2T+x+my6eKQ1pTMnorSJ/VP6o+ulN6bFsxe+fmHxU6f7CoJ/uSTE7ec8kDEP374+Zd5opVnjh9HxS69+rgnu6ArZK75PwxZl2E+YXprXUp3bWlp+agnT0DCZ0C6xT6fzDm7//NPZgq2fPK5yZwSAvyweGYxAh8H4Nu1tRcqmjNTsl6egWL+5+Cajg/ryM2sflpbe7u0vBJ5j545Q4CDiz//8ZMTovdRp/NQpT+55fTw7IsIXH9qVOntq5dqOrurszKy7SdamDH+Iaasxxj5ICGnIKPzwgUARgEfBeCjH77LXfl5r/STzz/5THRCCfzJzOIPp5WshOiEOl16GyTc2NidmVGQI3wwkqH3z7BfPYZnGx+Br1LAp1DAoNPFTh9+6ITAH3GVwJ+fyPvsk4clRMLHaeBOCpjfxvonRGWMKKDSk6PTCzK6UaNHURoNvG7Shx9+HlwMAfhL0X4a+BNHrqOj4ybHUUSn0YgBuBNUuiA9epWm0d8+KpO0ysgXopEQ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" />
                                </xsl:otherwise>
                              </xsl:choose>
                            </td>
                            <td style="vertical-align: middle;">
                              <div class="brand-name">PEKEFE</div>
                              <div class="brand-sub">İSPİR YÖRESEL ÜRÜNLER · 2014'TEN BERİ</div>
                            </td>
                          </tr>
                        </table>
                      </div>
                    <xsl:call-template name="render-party-block">
                      <xsl:with-param name="partyNode" select="cac:AccountingSupplierParty/cac:Party" />
                    </xsl:call-template>
                  </td>
                  <td class="gib-center" style="width: 19%;">
                    <svg width="60" height="60" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg">
    <circle cx="36" cy="36" r="33" fill="#ffffff" stroke="#b91c1c" stroke-width="2"/>
    <circle cx="36" cy="36" r="21" fill="none" stroke="#b91c1c" stroke-width="0.9" stroke-dasharray="2,1.5"/>
    <circle cx="36" cy="36" r="16.5" fill="#b91c1c"/>
    <text x="36" y="40.5" text-anchor="middle" font-family="Georgia, Arial, sans-serif" font-size="13.5" font-weight="bold" fill="#ffffff" letter-spacing="0.8">GİB</text>
    <text x="36" y="11.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="4.4" font-weight="bold" fill="#b91c1c">T.C. HAZİNE VE MALİYE</text>
    <text x="36" y="63.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="4.2" font-weight="bold" fill="#b91c1c">GELİR İDARESİ BAŞK.</text>
  </svg>
                    <div><span class="doc-title-pill">E-ARŞİV FATURA</span></div>
                  </td>
                  <td style="width: 37%; text-align: center;">
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="text-align: center; padding-bottom: 6px;">
                          <div class="qr-box">
                            <div id="qrcode" class="qrcode" style="width: 82px; height: 82px; overflow: hidden;"></div>
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td>
                    <div id="qrvalue" style="display: none;">{
                      "vkntckn": "<xsl:value-of select="normalize-space(cac:AccountingSupplierParty/cac:Party/cac:PartyIdentification[1]/cbc:ID)" />",
                      "avkntckn": "<xsl:value-of select="normalize-space(cac:AccountingCustomerParty/cac:Party/cac:PartyIdentification[1]/cbc:ID)" />",
                      "senaryo": "<xsl:value-of select="normalize-space(cbc:ProfileID)" />",
                      "tip": "<xsl:value-of select="normalize-space(cbc:InvoiceTypeCode)" />",
                      "tarih": "<xsl:value-of select="normalize-space(cbc:IssueDate)" />",
                      "no": "<xsl:value-of select="normalize-space(cbc:ID)" />",
                      "ettn": "<xsl:value-of select="normalize-space(cbc:UUID)" />",
                      "parabirimi": "<xsl:value-of select="normalize-space(cbc:DocumentCurrencyCode)" />",
                      "malhizmettoplam": "<xsl:value-of select="normalize-space(cac:LegalMonetaryTotal/cbc:LineExtensionAmount)" />",
                      <xsl:for-each select="cac:TaxTotal[1]/cac:TaxSubtotal">"kdvmatrah(<xsl:value-of select="normalize-space(cbc:Percent)" />)": "<xsl:value-of select="normalize-space(cbc:TaxableAmount)" />","hesaplanankdv(<xsl:value-of select="normalize-space(cbc:Percent)" />)": "<xsl:value-of select="normalize-space(cbc:TaxAmount)" />",</xsl:for-each>
                      "vergidahil": "<xsl:value-of select="normalize-space(cac:LegalMonetaryTotal/cbc:TaxInclusiveAmount)" />",
                      "odenecek": "<xsl:value-of select="normalize-space(cac:LegalMonetaryTotal/cbc:PayableAmount)" />"
                    }</div>
                    <script type="text/javascript">
                      try {
                        var qrEl = document.getElementById("qrcode");
                        var qrValEl = document.getElementById("qrvalue");
                        if (qrEl &amp;&amp; qrValEl &amp;&amp; typeof QRCode !== "undefined") {
                          var qrcode = new QRCode(qrEl, { width: 82, height: 82, correctLevel: QRCode.CorrectLevel.L });
                          var rawTxt = (qrValEl.textContent || qrValEl.innerText || qrValEl.innerHTML || "").trim();
                          qrcode.makeCode(JSON.stringify(JSON.parse(rawTxt)));
                          var kids = qrEl.querySelectorAll("img, canvas, table");
                          for (var qi = 0; qi &lt; kids.length; qi++) {
                            kids[qi].style.width = "82px";
                            kids[qi].style.height = "82px";
                          }
                        }
                      } catch (e) {}
                    </script>
                    <table class="meta-box">
                      <tr><td class="lbl">Özelleştirme No</td><td class="val"><xsl:value-of select="cbc:CustomizationID" /></td></tr>
                      <tr><td class="lbl">Senaryo</td><td class="val"><xsl:value-of select="cbc:ProfileID" /></td></tr>
                      <tr><td class="lbl">Fatura Tipi</td><td class="val"><xsl:value-of select="cbc:InvoiceTypeCode" /></td></tr>
                      <tr><td class="lbl">Fatura No</td><td class="val" style="color: #6b1d2f;"><xsl:value-of select="cbc:ID" /></td></tr>
                      <tr>
                        <td class="lbl">Fatura Tarihi</td>
                        <td class="val"><xsl:call-template name="format-date-tr"><xsl:with-param name="dateStr" select="cbc:IssueDate" /></xsl:call-template></td>
                      </tr>
                      <xsl:if test="cbc:IssueTime != ''">
                        <tr>
                          <td class="lbl">Düzenleme Zamanı</td>
                          <td class="val"><xsl:value-of select="substring(cbc:IssueTime, 1, 8)" /></td>
                        </tr>
                      </xsl:if>
                    </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div class="ettn-strip">
                <strong>ETTN:</strong>&#160;<xsl:value-of select="cbc:UUID" />
                <xsl:if test="cac:OrderReference/cbc:ID != ''">
                  &#160;&#160;|&#160;&#160;<strong>Sipariş No:</strong>&#160;<xsl:value-of select="cac:OrderReference/cbc:ID" />
                </xsl:if>
              </div>

              <table class="party-table">
                <tr>
                  <td class="party-card">
                    <div class="card-head">SAYIN</div>
                    <xsl:call-template name="render-party-block">
                      <xsl:with-param name="partyNode" select="cac:AccountingCustomerParty/cac:Party" />
                    </xsl:call-template>
                  </td>
                  <td class="party-gap">&#160;</td>
                  <td class="party-card">
                    <div class="card-head">E-ARŞİV &amp; GÖNDERİM BİLGİLERİ</div>
                    <div class="party-line">
                      <strong>Gönderim Şekli:</strong>&#160;
                      <xsl:choose>
                        <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='SEND_TYPE' or cbc:DocumentTypeCode='SendingType' or cbc:ID='SendingType']/cbc:DocumentType != ''">
                          <xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='SEND_TYPE' or cbc:DocumentTypeCode='SendingType' or cbc:ID='SendingType']/cbc:DocumentType" />
                        </xsl:when>
                        <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='SEND_TYPE' or cbc:DocumentTypeCode='SendingType']/cbc:ID != ''">
                          <xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='SEND_TYPE' or cbc:DocumentTypeCode='SendingType']/cbc:ID" />
                        </xsl:when>
                        <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentType='ELEKTRONIK' or cbc:DocumentType='KAGIT']/cbc:DocumentType != ''">
                          <xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentType='ELEKTRONIK' or cbc:DocumentType='KAGIT']/cbc:DocumentType" />
                        </xsl:when>
                        <xsl:otherwise>ELEKTRONIK</xsl:otherwise>
                      </xsl:choose>
                    </div>
                    <xsl:if test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_WEBSITE' or cbc:DocumentTypeCode='WebAddress']/cbc:ID != '' or cac:AdditionalDocumentReference[cbc:ID='INT_WEBSITE' or cbc:ID='WebAddress']/cbc:DocumentDescription != '' or cac:AccountingSupplierParty/cac:Party/cbc:WebsiteURI != ''">
                      <div class="party-line">
                        <strong>Satış Web Adresi:</strong>&#160;
                        <xsl:choose>
                          <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_WEBSITE' or cbc:DocumentTypeCode='WebAddress']/cbc:ID != ''">
                            <xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_WEBSITE' or cbc:DocumentTypeCode='WebAddress']/cbc:ID" />
                          </xsl:when>
                          <xsl:when test="cac:AdditionalDocumentReference[cbc:ID='INT_WEBSITE' or cbc:ID='WebAddress']/cbc:DocumentDescription != ''">
                            <xsl:value-of select="cac:AdditionalDocumentReference[cbc:ID='INT_WEBSITE' or cbc:ID='WebAddress']/cbc:DocumentDescription" />
                          </xsl:when>
                          <xsl:otherwise><xsl:value-of select="cac:AccountingSupplierParty/cac:Party/cbc:WebsiteURI" /></xsl:otherwise>
                        </xsl:choose>
                      </div>
                    </xsl:if>
                    <xsl:if test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_METHOD']/cbc:ID != '' or cac:AdditionalDocumentReference[cbc:ID='INT_PAYMENT_METHOD']/cbc:DocumentDescription != ''">
                      <div class="party-line">
                        <strong>Ödeme Şekli:</strong>&#160;
                        <xsl:choose>
                          <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_METHOD']/cbc:ID != ''">
                            <xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_METHOD']/cbc:ID" />
                          </xsl:when>
                          <xsl:otherwise>
                            <xsl:value-of select="cac:AdditionalDocumentReference[cbc:ID='INT_PAYMENT_METHOD']/cbc:DocumentDescription" />
                          </xsl:otherwise>
                        </xsl:choose>
                      </div>
                    </xsl:if>
                    <xsl:if test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_AGENT']/cbc:ID != '' or cac:AdditionalDocumentReference[cbc:ID='INT_PAYMENT_AGENT']/cbc:DocumentDescription != ''">
                      <div class="party-line">
                        <strong>Ödeme Aracısı:</strong>&#160;
                        <xsl:choose>
                          <xsl:when test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_AGENT']/cbc:ID != ''">
                            <xsl:value-of select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_AGENT']/cbc:ID" />
                          </xsl:when>
                          <xsl:otherwise>
                            <xsl:value-of select="cac:AdditionalDocumentReference[cbc:ID='INT_PAYMENT_AGENT']/cbc:DocumentDescription" />
                          </xsl:otherwise>
                        </xsl:choose>
                      </div>
                    </xsl:if>
                    <xsl:if test="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_METHOD' or cbc:DocumentTypeCode='INT_PAYMENT_DATE']/cbc:IssueDate != ''">
                      <div class="party-line"><strong>Ödeme Tarihi:</strong>&#160;<xsl:call-template name="format-date-tr"><xsl:with-param name="dateStr" select="cac:AdditionalDocumentReference[cbc:DocumentTypeCode='INT_PAYMENT_METHOD' or cbc:DocumentTypeCode='INT_PAYMENT_DATE'][1]/cbc:IssueDate" /></xsl:call-template></div>
                    </xsl:if>
                    <xsl:if test="cac:Delivery/cac:CarrierParty/cac:PartyName/cbc:Name != ''">
                      <div class="party-line">
                        <strong>Kargo / Taşıyıcı:</strong>&#160;<xsl:value-of select="cac:Delivery/cac:CarrierParty/cac:PartyName/cbc:Name" />
                        <xsl:if test="cac:Delivery/cac:CarrierParty/cac:PartyIdentification/cbc:ID != ''">
                          &#160;(VKN: <xsl:value-of select="cac:Delivery/cac:CarrierParty/cac:PartyIdentification/cbc:ID" />)
                        </xsl:if>
                      </div>
                    </xsl:if>
                    <xsl:if test="cac:OrderReference/cbc:ID != ''">
                      <div class="party-line"><strong>Sipariş No:</strong>&#160;<xsl:value-of select="cac:OrderReference/cbc:ID" />
                        <xsl:if test="cac:OrderReference/cbc:IssueDate != ''">
                          &#160;(<xsl:call-template name="format-date-tr"><xsl:with-param name="dateStr" select="cac:OrderReference/cbc:IssueDate" /></xsl:call-template>)
                        </xsl:if>
                      </div>
                    </xsl:if>
                    <div class="party-line"><strong>Para Birimi:</strong>&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" />&#160;&#183;&#160;<strong>Kalem Sayısı:</strong>&#160;<xsl:value-of select="count(cac:InvoiceLine)" /></div>
                  </td>
                </tr>
              </table>

              <table class="items-tbl">
                <thead>
                  <tr>
                    <th class="ctr" style="width: 5%;">Sıra No</th>
                    <th style="width: 34%;">Malzeme / Hizmet Açıklaması</th>
                    <th class="num" style="width: 11%;">Miktar</th>
                    <th class="num" style="width: 12%;">Birim Fiyat</th>
                    <th class="num" style="width: 10%;">İskonto</th>
                    <th class="ctr" style="width: 8%;">KDV %</th>
                    <th class="num" style="width: 9%;">KDV Tutarı</th>
                    <th class="num" style="width: 11%;">Mal Hizmet Tutarı</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="cac:InvoiceLine">
                    <tr>
                      <td class="ctr"><xsl:value-of select="cbc:ID" /></td>
                      <td>
                        <strong><xsl:value-of select="cac:Item/cbc:Name" /></strong>
                        <xsl:if test="cac:Item/cbc:Description != ''">
                          <div style="font-size: 8.5px; color: #7a665b;"><xsl:value-of select="cac:Item/cbc:Description" /></div>
                        </xsl:if>
                      </td>
                      <td class="num">
                        <xsl:value-of select="format-number(cbc:InvoicedQuantity, '#.##0,##', 'tr')" />&#160;
                        <xsl:call-template name="unit-name-tr">
                          <xsl:with-param name="code" select="cbc:InvoicedQuantity/@unitCode" />
                        </xsl:call-template>
                      </td>
                      <td class="num">
                        <xsl:value-of select="format-number(cac:Price/cbc:PriceAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" />
                      </td>
                      <td class="num">
                        <xsl:choose>
                          <xsl:when test="cac:AllowanceCharge[cbc:ChargeIndicator='false']/cbc:Amount &gt; 0">
                            <xsl:value-of select="format-number(sum(cac:AllowanceCharge[cbc:ChargeIndicator='false']/cbc:Amount), '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" />
                          </xsl:when>
                          <xsl:otherwise>0,00&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" /></xsl:otherwise>
                        </xsl:choose>
                      </td>
                      <td class="ctr">
                        %<xsl:value-of select="format-number(cac:TaxTotal/cac:TaxSubtotal[1]/cbc:Percent, '0,##', 'tr')" />
                      </td>
                      <td class="num">
                        <xsl:value-of select="format-number(cac:TaxTotal/cbc:TaxAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" />
                      </td>
                      <td class="num">
                        <strong><xsl:value-of select="format-number(cbc:LineExtensionAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../cbc:DocumentCurrencyCode" /></strong>
                      </td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>

              <table class="w-full">
                <tr>
                  <td style="width: 54%; vertical-align: top; padding-right: 12px;">
                    <div class="yalniz-box">
                      <strong>Yalnız:</strong>&#160;
                      <xsl:call-template name="amount-in-words-tr">
                        <xsl:with-param name="amount" select="cac:LegalMonetaryTotal/cbc:PayableAmount" />
                        <xsl:with-param name="currency" select="cbc:DocumentCurrencyCode" />
                      </xsl:call-template>
                    </div>
                    <div class="notes-box">
                      <strong>Notlar &amp; Açıklamalar:</strong>
                      <xsl:for-each select="cbc:Note">
                        <xsl:if test="normalize-space(.) != '' and not(starts-with(normalize-space(.), 'Yalnız:'))">
                          <div>• <xsl:value-of select="." /></div>
                        </xsl:if>
                      </xsl:for-each>
                      <xsl:if test="not(cbc:Note[contains(., 'e-Arşiv izni')])">
           <div style="margin-top: 5px; color: #6b1d2f; font-weight: bold;">e-Arşiv izni kapsamında elektronik ortamda iletilmiştir.</div>
         </xsl:if>
         <xsl:if test="not(cbc:Note[contains(., 'İrsaliye yerine')])">
           <div style="color: #6b1d2f; font-weight: bold;">İrsaliye yerine geçer.</div>
         </xsl:if>
                    </div>
                  </td>
                  <td style="width: 46%; vertical-align: top;">
                    <table class="totals-tbl">
                      <tr>
                        <td class="lbl">Mal Hizmet Toplam Tutarı</td>
                        <td class="val"><xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:LineExtensionAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                      </tr>
                      <tr>
                        <td class="lbl">Toplam İskonto</td>
                        <td class="val">
                          <xsl:choose>
                            <xsl:when test="cac:LegalMonetaryTotal/cbc:AllowanceTotalAmount &gt; 0">
                              <xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:AllowanceTotalAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" />
                            </xsl:when>
                            <xsl:otherwise>0,00&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></xsl:otherwise>
                          </xsl:choose>
                        </td>
                      </tr>
                      <tr>
                        <td class="lbl">Net Tutar (Matrah)</td>
                        <td class="val">
                          <xsl:variable name="taxExcl" select="number(cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount)" />
                          <xsl:variable name="taxSum" select="number(cac:TaxTotal[1]/cbc:TaxAmount)" />
                          <xsl:variable name="lineNet" select="number(cac:LegalMonetaryTotal/cbc:LineExtensionAmount) - number(cac:LegalMonetaryTotal/cbc:AllowanceTotalAmount)" />
                          <xsl:choose>
                            <xsl:when test="$taxExcl &gt; 0 and not($taxExcl = $taxSum and $lineNet &gt; $taxExcl)">
                              <xsl:value-of select="format-number($taxExcl, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" />
                            </xsl:when>
                            <xsl:otherwise>
                              <xsl:value-of select="format-number($lineNet, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" />
                            </xsl:otherwise>
                          </xsl:choose>
                        </td>
                      </tr>
                      <xsl:for-each select="cac:TaxTotal/cac:TaxSubtotal">
                        <tr>
                          <td class="lbl">
                            Hesaplanan&#160;
                            <xsl:choose>
                              <xsl:when test="cac:TaxCategory/cac:TaxScheme/cbc:Name != ''"><xsl:value-of select="cac:TaxCategory/cac:TaxScheme/cbc:Name" /></xsl:when>
                              <xsl:otherwise>KDV</xsl:otherwise>
                            </xsl:choose>
                            &#160;(%<xsl:value-of select="format-number(cbc:Percent, '0,##', 'tr')" />)
                          </td>
                          <td class="val"><xsl:value-of select="format-number(cbc:TaxAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../../cbc:DocumentCurrencyCode" /></td>
                        </tr>
                      </xsl:for-each>
                      <xsl:for-each select="cac:WithholdingTaxTotal/cac:TaxSubtotal">
                        <tr>
                          <td class="lbl">
                            Tevkifat (<xsl:value-of select="cac:TaxCategory/cac:TaxScheme/cbc:Name" /> %<xsl:value-of select="format-number(cbc:Percent, '0,##', 'tr')" />)
                          </td>
                          <td class="val">-<xsl:value-of select="format-number(cbc:TaxAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="../../cbc:DocumentCurrencyCode" /></td>
                        </tr>
                      </xsl:for-each>
                      <tr>
                        <td class="lbl">Vergiler Dahil Toplam Tutar</td>
                        <td class="val"><xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:TaxInclusiveAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                      </tr>
                      <tr class="grand">
                        <td class="lbl" style="background:#6b1d2f; color:#faf6ef;">Ödenecek Tutar</td>
                        <td class="val" style="color:#ffffff;"><xsl:value-of select="format-number(cac:LegalMonetaryTotal/cbc:PayableAmount, '#.##0,00', 'tr')" />&#160;<xsl:value-of select="cbc:DocumentCurrencyCode" /></td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div class="footer-line">
                Bu belge 213 sayılı V.U.K. ve GİB UBL-TR v1.2 standartlarına göre elektronik ortamda düzenlenmiştir.
                <xsl:if test="contains(cac:AccountingSupplierParty/cac:Party/cac:PartyName/cbc:Name, 'PEKEFE') or cac:AccountingSupplierParty/cac:Party/cac:PartyIdentification/cbc:ID = '29353587754'">
                  &#160;&#183;&#160;PEKEFE İspir Yöresel Ürünler · İşletme Kayıt No: TR-25-K-006126
                </xsl:if>
              </div>
            </div>
          </div>
        </body>
      </html>
    </xsl:for-each>
  </xsl:template>
</xsl:stylesheet>