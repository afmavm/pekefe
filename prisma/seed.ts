import { PrismaClient } from '../src/generated-client'
import bcrypt from 'bcryptjs'
const prisma = new PrismaClient()

async function main() {
  console.log('Seeding data...')

  // Clear old data to prevent delicatessen leftovers
  console.log('Cleaning up old products and relations...')
  await prisma.productionOrder.deleteMany({})
  await prisma.wasteLog.deleteMany({})
  await prisma.productUnit.deleteMany({})
  await prisma.recipeItem.deleteMany({})
  await prisma.stockCycleCountItem.deleteMany({})
  await prisma.stockCycleCount.deleteMany({})
  await prisma.routeStep.deleteMany({})
  await prisma.workstation.deleteMany({})
  await prisma.productionPlan.deleteMany({})
  await prisma.productVariant.deleteMany({})
  await prisma.stockLocation.deleteMany({})
  await prisma.stockTransaction.deleteMany({})
  await prisma.stockTransfer.deleteMany({})
  await prisma.invoiceItem.deleteMany({})
  await prisma.invoice.deleteMany({})
  await prisma.order.deleteMany({})
  await prisma.coupon.deleteMany({})
  await prisma.campaign.deleteMany({})
  await prisma.feedback.deleteMany({})
  await prisma.blogPost.deleteMany({})

  // Seed default PEKEFE Blog Posts
  const defaultBlogPosts = [
    {
      title: "Geleneksel İspir Dut Gün Pekmezi Nasıl Üretilir?",
      slug: "geleneksel-ispir-dut-pekmezi-nasil-uretilir",
      category: "Geleneksel Üretim",
      image: "/ispir-dut-hasadi.png",
      metaDesc: "İspir yaylalarında yetişen saf beyaz dutların yüksek ateşte yakılmadan güneşte doğal yoğunlaştırılma hikâyesi.",
      content: `İspir'in temiz yaylalarında yetişen beyaz dutlar, tam olgunlaşma döneminde 4 kişilik hasavan bezleriyle toprağa değmeden toplanır.\n\nToplanan dutlar, hiçbir kimyasal katkı maddesi veya ilave şeker eklenmeksizin preslenir ve doğal şırası elde edilir. Dut şırası yüksek ateşte yakılmadan, İspir'in nemsiz yayla güneşinin doğal sıcaklığında sabırla yoğunlaştırılır.\n\nBu sayede dut gün pekmezi açık kehribar rengini, hafif taze meyve aromasını ve doğal kıvamını korur. Cam kavanozlara doldurularak özenle mühürlenir.`,
      readTime: "5 dk okuma",
      isActive: true,
    },
    {
      title: "Ham Çiçek Balı ve İşlenmiş Bal Arasındaki 5 Temel Fark",
      slug: "ham-cicek-bali-ve-islenmis-bal-arasindaki-farklar",
      category: "Doğal Beslenme",
      image: "/ispir-kackar-yaylalari-manzara.webp",
      metaDesc: "Pastörize edilmemiş, 45 derece üzerinde ısıtılmamış hakiki ham çiçek balının polen ve doğal aroma zenginliği.",
      content: `Market raflarında gördüğünüz berrak ve akışkan ballar ile kovan çıkışı elde edilen ham bal arasında belirgin doku ve aroma farkları bulunur.\n\n1. Pastörizasyon: Endüstriyel ballar kristalleşmeyi geciktirmek için yüksek ısıda (65-70°C) ısıtılır. PEKEFE ham balı ise asla 45°C üzerine çıkarılmaz.\n2. Polen Filtreleme: Ham balda çiçek polenleri doğal haliyle muhafaza edilir.\n3. Kristalleşme (Donma): Hakiki ham bal serin ortamda zamanla kristalleşebilir; bu durum doğal yapısının göstergesidir.\n4. Aroma ve Tat Zenginliği: 2200m rakımlı Kaçkar yaylalarının çiçek kokusu ham balda hissedilir.`,
      readTime: "4 dk okuma",
      isActive: true,
    },
    {
      title: "Pestil ve Köme Hazırlamanın İncelikleri: İspir Gelenekleri",
      slug: "pestil-ve-kome-hazirlamanin-incelikleri",
      category: "Yöresel Tarifler",
      image: "/ispir-pestil-kurutma-gercek.png",
      metaDesc: "Keten bezlerde güneşte kurutulan doğal dut pestili ve cevizli İspir kömesinin asırlık lezzet sırları.",
      content: `Doğu Anadolu'nun geleneksel sofralarındaki özel lezzetlerden olan pestil ve köme, yaz sonu dut hasadıyla başlar.\n\nSüt, un ve süzme dut şırasından ilave şeker ve glikoz katılmadan hazırlanan kıvamlı harç, geleneksel keten bezlere incecik serilir. Yerli İspir cevizleri ipe dizilerek bu harca özenle batırılır.\n\nTemiz dağ havasında ve güneşte kurutulan köme ve pestiller, hiçbir koruyucu madde içermeksizin lezzetini korur.`,
      readTime: "6 dk okuma",
      isActive: true,
    },
    {
      title: "Dut Gün Pekmezinin Doğal Yapısı ve Sofra Önerileri",
      slug: "dut-pekmezinin-sagliga-faydalari",
      category: "Gastronomi Rehberi",
      image: "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
      metaDesc: "Yüksek ateşte yakılmadan güneşte yoğunlaştırılan dut gün pekmezinin özellikleri ve kahvaltılık sunum önerileri.",
      content: `Geleneksel İspir dut gün pekmezi, yalnızca %100 saf dut şırasının güneş sıcaklığıyla yoğunlaştırılmasından elde edilir; ilave rafine şeker ve glikoz şurubu içermez.\n\n- Güneş Yoğunlaştırması: Yüksek ateşte yakılmadığı için açık kehribar rengini ve yumuşak aromasını korur.\n- Kahvaltı Eşleştirmesi: Sabah kahvaltılarında taş değirmen tahiniyle karıştırılarak veya sıcak ekmek eşliğinde sunulabilir.\n- Muhafaza: Güneş görmeyen serin ortamda, cam kavanozda ve kuru tahta/seramik kaşıkla tüketilmesi önerilir.`,
      readTime: "3 dk okuma",
      isActive: true,
    },
    {
      title: "İspir Yaylalarının 2200m Rakımlı Flora Zenginliği",
      slug: "ispir-yaylalarinin-2200m-rakimli-flora-zenginligi",
      category: "Doğa & Coğrafya",
      image: "/ispir-yedi-goller-kackar-manzara.webp",
      metaDesc: "Kaçkar dağlarının eteklerindeki endemik çiçek türleri ve PEKEFE lezzetlerinin essiz aromatik kaynağı.",
      content: `Erzurum İspir bölgesi, yüksek rakımı, temiz su kaynakları ve sanayi kirliliğinden uzak bakir doğasıyla Türkiye'nin en değerli arıcılık ve meyvecilik merkezlerinden biridir.\n\n2200 metrenin üzerindeki yaylalarda yetişen binlerce endemik çiçek türü, nektar zenginliği açısından eşsizdir. Kimyasal tarım ilaçlarının ulaşamadığı bu yüksek coğrafya, PEKEFE bal ve pekmezlerinin %100 katkısız ve saf olmasının arkasındaki ana sırdır.`,
      readTime: "5 dk okuma",
      isActive: true,
    }
  ];

  for (const post of defaultBlogPosts) {
    await prisma.blogPost.create({ data: post });
  }
  await prisma.authLog.deleteMany({})
  await prisma.product.deleteMany({})
  await prisma.categoryDetail.deleteMany({})
  await prisma.subAccount.deleteMany({})
  await prisma.transaction.deleteMany({})
  await prisma.currentAccount.deleteMany({})
  await prisma.user.deleteMany({})
  await prisma.warehouse.deleteMany({})
  await prisma.branch.deleteMany({})

  const hashedPassword = await bcrypt.hash('password123', 10)

  // 0. Branches
  const defaultBranch = await prisma.branch.create({
    data: {
      id: 'default-branch',
      name: 'Merkez Şube',
      code: 'BR-MRKZ',
      address: 'Manisa OSB',
      phone: '0236 111 22 33'
    }
  });

  const subeBranch = await prisma.branch.create({
    data: {
      id: 'sube-branch',
      name: 'İstanbul Şubesi',
      code: 'BR-IST',
      address: 'Ataşehir, İstanbul',
      phone: '0216 111 22 33'
    }
  });

  // 0.1 Warehouses
  const merkezDepo = await prisma.warehouse.create({
    data: {
      id: '1',
      name: 'Merkez Depo',
      code: 'WH-MRKZ',
      type: 'Merkez',
      address: 'Erzurum OSB, 3. Cadde',
      branchId: defaultBranch.id
    }
  });

  const subeDepo = await prisma.warehouse.create({
    data: {
      id: '2',
      name: 'Şube Depo',
      code: 'WH-SUBE',
      type: 'Şube',
      address: 'İstanbul Anadolu Yakası',
      branchId: subeBranch.id
    }
  });

  const uretimBandi = await prisma.warehouse.create({
    data: {
      id: '3',
      name: 'Üretim Bandı',
      code: 'WH-URT',
      type: 'Üretim',
      address: 'Yakutiye Fabrika Alanı',
      branchId: defaultBranch.id
    }
  });

  // 0.2 Users
  await prisma.user.create({
    data: {
      email: 'admin@nexab2b.com',
      name: 'Nexa Admin (Super)',
      password: hashedPassword,
      role: 'SUPER_ADMIN',
      isApproved: true
    }
  })

  await prisma.user.create({
    data: {
      email: 'manager@nexab2b.com',
      name: 'Nexa Yönetici',
      password: hashedPassword,
      role: 'ADMIN',
      isApproved: true
    }
  })

  await prisma.user.create({
    data: {
      email: 'branch_manager@pekefe.com',
      name: 'Ahmet Şube Yöneticisi',
      password: hashedPassword,
      role: 'BRANCH_MANAGER',
      isApproved: true,
      branchId: subeBranch.id
    }
  })

  await prisma.user.create({
    data: {
      email: 'warehouse_supervisor@pekefe.com',
      name: 'Mehmet Depo Sorumlusu',
      password: hashedPassword,
      role: 'WAREHOUSE_SUPERVISOR',
      isApproved: true,
      branchId: subeBranch.id,
      warehouseId: subeDepo.id
    }
  })

  await prisma.user.create({
    data: {
      email: 'sales_staff@pekefe.com',
      name: 'Veli Satış Personeli',
      password: hashedPassword,
      role: 'SALES_STAFF',
      isApproved: true,
      branchId: subeBranch.id
    }
  })

  await prisma.user.create({
    data: {
      email: 'ahmet@zeta.com',
      name: 'Ahmet Yılmaz',
      password: hashedPassword,
      role: 'DEALER',
      isApproved: true
    }
  })

  // 1. Categories
  await prisma.categoryDetail.create({
    data: {
      name: 'geleneksel lezzetler',
      attributes: [
        { name: "Malzeme", type: "text", isRequired: true },
        { name: "Hava Kanalı", type: "text", isRequired: false }
      ],
      variants: ["Boyut"]
    }
  })

  await prisma.categoryDetail.create({
    data: {
      name: 'yöresel ürünler',
      attributes: [
        { name: "Malzeme", type: "text", isRequired: true },
        { name: "Hava Kanalı", type: "text", isRequired: false },
        { name: "unit", type: "text", isRequired: false }
      ],
      variants: []
    }
  })

  await prisma.categoryDetail.create({
    data: {
      name: 'Hammadde',
      attributes: [
        { name: "unit", type: "text", isRequired: false }
      ],
      variants: []
    }
  })

  await prisma.categoryDetail.create({
    data: {
      name: 'Tekstil',
      attributes: [
        { name: "Marka", type: "text", isRequired: true },
        { name: "Kumaş Türü", type: "text", isRequired: false }
      ],
      variants: ["Renk", "Beden"]
    }
  })

  // 2. Products (Hammaddeler & Mamuller)
  await prisma.product.create({
    data: {
      name: '304 Paslanmaz Çelik Sac (Plaka)',
      sku: 'RAW-SAC-01',
      category: 'Hammadde',
      stock: 500,
      criticalLimit: 100,
      cost: 350,
      price: 0,
      image: "https://placehold.co/100?text=Sac",
      isRawMaterial: true,
      images: [],
      attributes: {}
    }
  })

  await prisma.product.create({
    data: {
      name: 'Körük Derisi ve Körük Körüğü',
      sku: 'RAW-DERI-01',
      category: 'Hammadde',
      stock: 250,
      criticalLimit: 50,
      cost: 150,
      price: 0,
      image: "https://placehold.co/100?text=Deri",
      isRawMaterial: true,
      images: [],
      attributes: {}
    }
  })

  await prisma.product.create({
    data: {
      name: 'Doğal Deri Bağlama İpi',
      sku: 'RAW-IP-01',
      category: 'Hammadde',
      stock: 1000,
      criticalLimit: 100,
      cost: 20,
      price: 0,
      image: "https://placehold.co/100?text=Ip",
      isRawMaterial: true,
      images: [],
      attributes: {}
    }
  })

  await prisma.product.create({
    data: {
      name: 'Galvaniz Sac (Rulo)',
      sku: 'HAM-SAC-GALV',
      category: 'Hammadde',
      stock: 4995,
      criticalLimit: 500,
      cost: 15,
      price: 35,
      image: "https://images.unsplash.com/photo-1518552796036-6e3e5b128522?auto=format&fit=crop&q=80&w=400",
      isRawMaterial: true,
      images: [],
      attributes: { unit: 'kg' }
    }
  })

  await prisma.product.create({
    data: {
      name: 'Suni Deri (Rulo)',
      sku: 'HAM-DERI-SUNI',
      category: 'Hammadde',
      stock: 1999,
      criticalLimit: 200,
      cost: 30,
      price: 65,
      image: "https://images.unsplash.com/photo-1620600574044-67d739814eb3?auto=format&fit=crop&q=80&w=400",
      isRawMaterial: true,
      images: [],
      attributes: { unit: 'm2' }
    }
  })

  await prisma.product.create({
    data: {
      name: 'Ahşap Sunta Tutamaç',
      sku: 'HAM-SUNTA',
      category: 'Hammadde',
      stock: 9980,
      criticalLimit: 500,
      cost: 2,
      price: 5,
      image: "https://images.unsplash.com/photo-1550985552-87fc03afb871?auto=format&fit=crop&q=80&w=400",
      isRawMaterial: true,
      images: [],
      attributes: { unit: 'adet' }
    }
  })

  await prisma.product.create({
    data: {
      name: 'Körük Yayı',
      sku: 'HAM-YAY',
      category: 'Hammadde',
      stock: 14990,
      criticalLimit: 1000,
      cost: 0.8,
      price: 2,
      image: "https://images.unsplash.com/photo-1563223771-5fe403a4fd12?auto=format&fit=crop&q=80&w=400",
      isRawMaterial: true,
      images: [],
      attributes: { unit: 'adet' }
    }
  })

  await prisma.product.create({
    data: {
      name: 'Metal Menteşe',
      sku: 'HAM-MENTESE',
      category: 'Hammadde',
      stock: 19980,
      criticalLimit: 1000,
      cost: 0.75,
      price: 1.5,
      image: "https://images.unsplash.com/photo-1589139591321-7dd21ffb858e?auto=format&fit=crop&q=80&w=400",
      isRawMaterial: true,
      images: [],
      attributes: { unit: 'adet' }
    }
  })

  await prisma.product.create({
    data: {
      name: 'PEKEFE İspir Dut Gün Pekmezi (800g)',
      sku: 'PEKEFE-PEKMEZ-800',
      category: 'pekmez-cesitleri',
      stock: 150,
      criticalLimit: 20,
      price: 450,
      cost: 220,
      image: "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
      desc: "Yüksek ateşte yakılmadan Erzurum İspir'in temiz yayla güneşinde doğal olarak yoğunlaştırılan, %0 ilave şekerli geleneksel Dut Gün Pekmezi.",
      attributes: {
        "Menşei": "Erzurum / İspir",
        "Üretim": "Güneşte Yoğunlaştırma",
        unit: "adet",
        barcode: "8680000000015",
      },
      images: []
    }
  })

  await prisma.product.create({
    data: {
      name: 'PEKEFE Hakiki Yaprak Dut Pestili (500g)',
      sku: 'PEKEFE-PESTIL-500',
      category: 'pestil-kome',
      stock: 80,
      criticalLimit: 10,
      price: 380,
      cost: 190,
      image: "/ispir-pestil-kurutma-gercek.png",
      desc: "Keten bez üzerine serilerek İspir güneşinde kurutulan, glikoz ve ilave şeker içermeyen geleneksel yaprak dut pestili.",
      attributes: { unit: "adet", barcode: "8680000000022" },
      images: []
    }
  })

  await prisma.product.create({
    data: {
      name: 'PEKEFE Geleneksel İspir Cevizli Dut Kömesi (500g)',
      sku: 'PEKEFE-KOME-500',
      category: 'pestil-kome',
      stock: 120,
      criticalLimit: 15,
      price: 420,
      cost: 210,
      image: "/ispir-kome-gercek-hasat.jpg",
      desc: "Yerli İspir cevizleri pamuk ipe dizilerek saf İspir beyaz dut şırası harcıyla hazırlanan katkısız cevizli köme.",
      attributes: { unit: "adet", barcode: "8680000000039" },
      images: []
    }
  })

  await prisma.product.create({
    data: {
      name: 'PEKEFE Coğrafi İşaretli İspir Şeker Fasulyesi (1 Kg)',
      sku: 'PEKEFE-FASULYE-1KG',
      category: 'bakliyat',
      stock: 90,
      criticalLimit: 10,
      price: 350,
      cost: 170,
      image: "/ispir-dut-hasadi.png",
      desc: "Resmî Coğrafi İşaret tescilli, pişerken kabuk atmayan ve kendi suyunda kıvam alan gerçek İspir şeker fasulyesi.",
      attributes: { unit: 'adet' },
      images: []
    }
  })

  // 3. Current Accounts (Dealers)
  const zeta = await prisma.currentAccount.upsert({
    where: { email: 'muhasebe@zetamadencilik.com' },
    update: {},
    create: {
      name: 'Zeta Madencilik A.Ş.',
      type: 'Müşteri',
      taxId: '1234567890',
      taxOffice: 'Boğaziçi',
      phone: '0212 555 11 22',
      email: 'muhasebe@zetamadencilik.com',
      balance: 125000,
      dealerGroup: 'Platin',
      priceGroup: 'Özel İskonto',
      riskLimit: 500000,
      subAccounts: {
        create: [
          { name: 'Ahmet Yılmaz', email: 'ahmet@zeta.com', role: 'Satın Alma', balance: 5000 }
        ]
      }
    }
  })

  const omega = await prisma.currentAccount.upsert({
    where: { email: 'info@omegagida.com' },
    update: {},
    create: {
      name: 'Omega Gıda Ltd. Şti.',
      type: 'Müşteri',
      taxId: '9876543210',
      taxOffice: 'Marmara',
      phone: '0216 444 33 22',
      email: 'info@omegagida.com',
      balance: -45000,
      dealerGroup: 'Gold',
      priceGroup: 'Liste'
    }
  })

  // 4. Banks
  await prisma.bank.upsert({
    where: { id: 'BNK-01' },
    update: {},
    create: {
      id: 'BNK-01',
      name: 'Garanti BBVA',
      accountNumber: '1234-5678',
      iban: 'TR00 1111 2222 3333 4444 5555 66',
      balance: 450000,
      currency: 'TRY',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Garanti_BBVA_logo.svg/1024px-Garanti_BBVA_logo.svg.png'
    }
  })

  // 5. CMS
  const cmsDataFields = {
    heroTitle: "İspir'den Gelen Gelenek.",
    heroSubtitle: "2014'ten beri Erzurum İspir'de yüksek ateşte yakılmadan güneşte yoğunlaştırılan dut gün pekmezi ve katkısız yöresel lezzetler.",
    buttonText: "Ürünleri Keşfet",
    announcement: "Erzurum İspir'den Türkiye'nin Dört Bir Yanına Özenli Kargo",
    siteName: "PEKEFE Geleneksel & Doğal Lezzetler",
    primaryColor: "#493326",
    siteDescription: "2014'ten beri Erzurum İspir'in temiz yaylalarından güneşte yoğunlaştırılan dut gün pekmezi, yaprak dut pestili ve yöresel ürünler.",
    footerSlogan: "İspir'den Gelen Gelenek",
    contactPhone: "0(544) 149 4851",
    contactEmail: "info@pekefe.com",
    contactAddress: "Çamlıca Mahallesi, İspir / Erzurum, Türkiye",
    companyName: "PEKEFE İspir Yöresel Ürünler",
    bankName: "Ziraat Bankası",
    bankIban: "TR12 0001 0023 4567 8901 2345 67",
    socialWhatsapp: "05441494851",
    topBarText1: "Türkiye'nin Her Yerine Güvenli Sevkiyat",
    topBarText2: "%100 Katkısız & Geleneksel Üretim",
    pricingRules: "[]",
    shippingCarriers: "[]",
    themeTemplates: "[]",
    contentAnywhereRules: "[]",
    savedSectionTemplates: "[]",
    popupConfig: "{}",
    faqData: JSON.stringify([
      {
        category: "Sipariş ve Kargo",
        iconName: "Truck",
        questions: [
          { q: "Siparişim ne zaman kargoya verilir?", a: "Hafta içi saat 15:00'e kadar verilen siparişler aynı gün kargoya teslim edilmektedir." },
          { q: "Kargomu nasıl takip edebilirim?", a: "Sitemizin alt kısmında bulunan 'Kargom Nerede?' sayfasından veya Hesabım > Siparişlerim menüsünden takip edebilirsiniz." },
          { q: "Kargo ücreti ne kadar?", a: "B2B siparişlerinizde 5000 TL ve üzeri siparişlerde kargo ücretsizdir. Diğer siparişler için standart kargo ücreti 150 TL'dir." }
        ]
      },
      {
        category: "Ürün ve Üretim",
        iconName: "ShieldCheck",
        questions: [
          { q: "Dut Gün Pekmeziniz nasıl üretiliyor?", a: "Yüksek ateşte yakılmadan Erzurum İspir'in nemsiz yayla güneşinde doğal olarak yoğunlaştırılır; ilave şeker ve glikoz içermez." },
          { q: "Cam kavanozlar kargoda kırılır mı?", a: "Tüm siparişlerimiz çift kat darbe emici korumalı özel ambalajla İspir'den Türkiye'nin her yerine güvenle gönderilir." }
        ]
      },
      {
        category: "B2B ve Ödeme",
        iconName: "CreditCard",
        questions: [
          { q: "B2B / Toptan alım yapabilir miyim?", a: "Evet. Şirket evraklarınızla B2B portalımızdan anında başvuru yapabilir, toptan fiyatlara ve vadeli açık hesap ödemelerine erişebilirsiniz." },
          { q: "Ödeme yöntemleriniz nelerdir?", a: "B2B portalımız üzerinden kredi kartı (taksit imkanı ile) veya havale/EFT yoluyla güvenle ödeme yapabilirsiniz." }
        ]
      }
    ])
  };

  await prisma.cMSData.upsert({
    where: { id: 'singleton' },
    update: cmsDataFields,
    create: {
      id: 'singleton',
      ...cmsDataFields
    }
  })

  // 12. CMS Pages
  await prisma.cMSPage.upsert({
    where: { slug: '/' },
    update: {
      name: 'Ana Sayfa',
      status: 'Yayında',
      sections: JSON.stringify([
        { id: "s1", type: "hero", title: "Büyük Karşılama (Hero)", content: { heroTitle: "İspir'den Gelen Gelenek.", heroSubtitle: "Güneşte yoğunlaşan dut gün pekmezi ve katkısız yöresel İspir lezzetleri.", buttonText: "Ürünleri Keşfet" } },
        { id: "s2", type: "features", title: "Özellikler (Grid)", content: { items: 3 } }
      ])
    },
    create: {
      name: 'Ana Sayfa',
      slug: '/',
      status: 'Yayında',
      sections: JSON.stringify([
        { id: "s1", type: "hero", title: "Büyük Karşılama (Hero)", content: { heroTitle: "İspir'den Gelen Gelenek.", heroSubtitle: "Güneşte yoğunlaşan dut gün pekmezi ve katkısız yöresel İspir lezzetleri.", buttonText: "Ürünleri Keşfet" } },
        { id: "s2", type: "features", title: "Özellikler (Grid)", content: { items: 3 } }
      ])
    }
  });

  const hakkimizdaSections = JSON.stringify([
    {
      id: "hero",
      type: "hero",
      title: "Hero Bölümü",
      content: {
        badge: "Erzurum İspir · 2014'ten Beri",
        title: "Çoruh Vadisi'nin Geleneksel Lezzet Mirası",
        subtitle: "2014 yılından beri İspir'in temiz yayla ikliminde yüksek ateşte yakılmadan güneşte yoğunlaştırılan dut gün pekmezi, keten bezde kurutulan pestil ve yöresel tatları sofralarınıza ulaştırıyoruz."
      }
    },
    {
      id: "story",
      type: "story",
      title: "Hikayemiz",
      content: {
        badge: "Hikayemiz",
        title: "İspir'den Sofralara Uzanan Zanaat: Biz Kimiz?",
        paragraphs: [
          "2014 yılında Erzurum'un İspir ilçesinde İlhan Efe ve ailesinin emeğiyle temellerini attığımız PEKEFE'de, doğallığı bozmadan geleneksel üretimi yaşatma hedefiyle yola çıktık.",
          "Bugün ilave şekersiz dut gün pekmezi, yaprak dut pestili, cevizli köme, Coğrafi İşaret tescilli İspir şeker fasulyesi, Horis ve İspir kuru kaymağını aynı özenle buluşturuyoruz."
        ],
        bullets: [
          "Keten Hasavan Bezleriyle Doğal Hasat",
          "Güneşin Doğal Sıcaklığıyla Yoğunlaştırma",
          "%0 İlave Şeker & Glikozsuz Üretim",
          "Türkiye'nin 81 İline Korumalı Gönderim"
        ],
        foundingYear: "2014",
        foundingText: "2014'ten beri Erzurum İspir'de geleneksel yöntemlerle hazırlanan katkısız PEKEFE ürünleri."
      }
    },
    {
      id: "mission-vision",
      type: "mission-vision",
      title: "Misyon & Vizyon",
      content: {
        missionTitle: "Misyonumuz",
        missionText: "Erzurum İspir'in coğrafi mirasını ve kuşaktan kuşağa aktarılan üretim ustalığını katkısız, şeffaf ve güvenilir gıda standardıyla sofralara ulaştırmaktır.",
        visionTitle: "Vizyonumuz",
        visionText: "Türkiye'de katkısız yöresel İspir lezzetleri denildiğinde güven ve kaliteyle anılan öncü gastronomi markası olmaktır."
      }
    },
    {
      id: "stats",
      type: "stats",
      title: "Rakamlarla Biz",
      content: {
        title: "Rakamlarla PEKEFE Geleneksel & Doğal Lezzetler",
        items: [
          { value: "2014", label: "Kuruluş Yılı" },
          { value: "%100", label: "İlave Şekersiz & Katkısız" },
          { value: "İspir", label: "Erzurum Coğrafi Kökeni" }
        ]
      }
    }
  ]);

  await prisma.cMSPage.upsert({
    where: { slug: '/hakkimizda' },
    update: {
      name: 'Hakkımızda',
      status: 'Yayında',
      sections: hakkimizdaSections
    },
    create: {
      name: 'Hakkımızda',
      slug: '/hakkimizda',
      status: 'Yayında',
      sections: hakkimizdaSections
    }
  });

  await prisma.cMSPage.upsert({
    where: { slug: '/about' },
    update: {
      name: 'Hakkımızda (Eski)',
      status: 'Taslak',
      sections: JSON.stringify([])
    },
    create: {
      name: 'Hakkımızda (Eski)',
      slug: '/about',
      status: 'Taslak',
      sections: JSON.stringify([])
    }
  });

  // Populate default stock locations for all products
  console.log('Populating stock locations...');
  const allProducts = await prisma.product.findMany({});
  for (const prod of allProducts) {
    // 80% to Merkez Depo (1)
    const stock1 = Math.round(prod.stock * 0.8);
    const reserved1 = Math.round(prod.stock * 0.1);
    await prisma.stockLocation.create({
      data: {
        productId: prod.id,
        warehouseId: '1',
        stock: stock1,
        reserved: reserved1,
        minStock: prod.criticalLimit,
        criticalLimit: Math.round(prod.criticalLimit * 1.5),
        rack: 'A-1'
      }
    });

    // 20% to Şube Depo (2)
    const stock2 = Math.round(prod.stock * 0.2);
    await prisma.stockLocation.create({
      data: {
        productId: prod.id,
        warehouseId: '2',
        stock: stock2,
        reserved: 0,
        minStock: Math.round(prod.criticalLimit * 0.5),
        criticalLimit: Math.round(prod.criticalLimit * 0.8),
        rack: 'B-2'
      }
    });
  }

  console.log('Seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
