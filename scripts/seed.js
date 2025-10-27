const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
  // Create menus first if they don't exist
  const menuNames = ['Dashboard', 'Artikel', 'Pengguna'];
  const menus = [];

  for (const menuName of menuNames) {
    let menu = await prisma.menu.findFirst({
      where: { menu: menuName },
    });

    if (!menu) {
      menu = await prisma.menu.create({
        data: { menu: menuName },
      });
    }
    menus.push(menu);
  }

  console.log('Created/found menus:', menus);

  // Hash password
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash('password123', saltRounds);

  // Create admin user with permissions
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@infranexia.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@infranexia.com',
      password: hashedPassword,
      NIP: '1234567890',
      permissions: {
        create: [
          {
            menu: { connect: { id: menus[0].id } },
            create: true,
            read: true,
            update: true,
            delete: true,
            approve: true,
            publish: true,
            unpublish: true
          },
          {
            menu: { connect: { id: menus[1].id } },
            create: true,
            read: true,
            update: true,
            delete: true,
            approve: true,
            publish: true,
            unpublish: true
          },
          {
            menu: { connect: { id: menus[2].id } },
            create: true,
            read: true,
            update: true,
            delete: true,
            approve: true,
            publish: true,
            unpublish: true
          }
        ]
      }
    },
  });

  // Create editor user with limited permissions
  const editorUser = await prisma.user.upsert({
    where: { email: 'editor@infranexia.com' },
    update: {},
    create: {
      name: 'Editor User',
      email: 'editor@infranexia.com',
      password: hashedPassword,
      NIP: '0987654321',
      permissions: {
        create: [
          {
            menu: { connect: { id: menus[1].id } },
            create: true,
            read: true,
            update: true,
            delete: true,
            approve: false,
            publish: false,
            unpublish: false
          }
        ]
      }
    },
  });

  console.log('Created users:', { adminUser, editorUser });

  // Create article categories if they don't exist
  const categoryNames = ['Berita', 'Artikel', 'Pengumuman'];
  const categories = [];

  for (const categoryName of categoryNames) {
    let category = await prisma.article_category.findFirst({
      where: { name: categoryName },
    });

    if (!category) {
      category = await prisma.article_category.create({
        data: { name: categoryName },
      });
    }
    categories.push(category);
  }

  console.log('Created/found categories:', categories);

  // Create article statuses if they don't exist
  const statusNames = ['Draft', 'Pending Review', 'Published', 'Rejected'];
  const statuses = [];

  for (const statusName of statusNames) {
    let status = await prisma.article_status.findFirst({
      where: { status: statusName },
    });

    if (!status) {
      status = await prisma.article_status.create({
        data: { status: statusName },
      });
    }
    statuses.push(status);
  }

  console.log('Created/found statuses:', statuses);

  // Create article types if they don't exist
  const typeDefinitions = [
    { type_idn: 'Berita Utama', type_eng: 'Main News' },
    { type_idn: 'Artikel Opini', type_eng: 'Opinion Article' }
  ];
  const types = [];

  for (const typeDef of typeDefinitions) {
    let type = await prisma.article_type.findFirst({
      where: { type_idn: typeDef.type_idn },
    });

    if (!type) {
      type = await prisma.article_type.create({
        data: typeDef,
      });
    }
    types.push(type);
  }

  console.log('Created/found types:', types);

  // Create sample articles
  const currentDate = new Date();
  
  const sampleArticle1 = await prisma.article.create({
    data: {
      title_idn: 'Contoh Berita Utama',
      title_eng: 'Example Main News',
      summary_idn: 'Ini adalah ringkasan berita utama dalam Bahasa Indonesia',
      summary_eng: 'This is the main news summary in English',
      highlight: true,
      position: 1,
      id_type: types[0].id,
      id_status: statuses[2].id, // Published
      id_category: categories[0].id, // Berita
      id_user_create: adminUser.id,
      id_user_approve: adminUser.id,
      publishAt: currentDate,
      contents: {
        create: [
          {
            content_idn: '<p>Ini adalah konten berita utama dalam Bahasa Indonesia. Berisi informasi penting yang perlu diketahui oleh pembaca.</p>',
            content_eng: '<p>This is the main news content in English. Contains important information that readers need to know.</p>'
          }
        ]
      }
    },
  });

  const sampleArticle2 = await prisma.article.create({
    data: {
      title_idn: 'Contoh Artikel Opini',
      title_eng: 'Example Opinion Article',
      summary_idn: 'Ini adalah ringkasan artikel opini dalam Bahasa Indonesia',
      summary_eng: 'This is the opinion article summary in English',
      highlight: false,
      position: 2,
      id_type: types[1].id,
      id_status: statuses[1].id, // Pending Review
      id_category: categories[1].id, // Artikel
      id_user_create: editorUser.id,
      contents: {
        create: [
          {
            content_idn: '<p>Ini adalah konten artikel opini dalam Bahasa Indonesia. Berisi pendapat penulis tentang suatu topik.</p>',
            content_eng: '<p>This is the opinion article content in English. Contains the author\'s opinion on a topic.</p>'
          }
        ]
      }
    },
  });

  console.log('Created sample articles:', { sampleArticle1, sampleArticle2 });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
