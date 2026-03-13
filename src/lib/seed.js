const { PrismaClient } = require('@prisma/client')
const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3')
const bcrypt = require('bcryptjs')
const path = require('path')

const adapter = new PrismaBetterSqlite3({
  url: 'file:' + path.join(__dirname, '..', '..', 'prisma', 'dev.db'),
})
const prisma = new PrismaClient({ adapter })

async function main() {
  const hashed = await bcrypt.hash('admin123', 10)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@youroffice.com' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@youroffice.com',
      password: hashed,
      role: 'admin',
    }
  })

  console.log('✅ Admin created:', admin.email)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
