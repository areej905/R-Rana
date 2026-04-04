/**
 * Add test service and deal via the API (requires admin token)
 * First login to get token, then add service + deal
 * Run: node utils/addTestData.js
 */
import dns from 'dns'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })
dns.setServers(['8.8.8.8', '8.8.4.4'])

const BASE = `http://localhost:${process.env.PORT || 5000}/api`

async function post(url, body, token) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  })
  const data = await res.json()
  return { status: res.status, data }
}

async function get(url, token) {
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  })
  return await res.json()
}

async function main() {
  // ── Step 1: Get admin credentials from DB ────────────────────────────────
  console.log('🔐 Step 1: Login as admin...')
  
  // Try common test credentials
  const credentials = [
    { email: 'admin@beautifyhub.com', password: 'admin123' },
    { email: 'admin@salon.com', password: 'admin123' },
    { email: 'araheem2701@gmail.com', password: 'admin123' },
  ]

  let token = null
  for (const cred of credentials) {
    const result = await post(`${BASE}/auth/admin/login`, cred)
    if (result.status === 200 && result.data.token) {
      token = result.data.token
      console.log(`   ✅ Logged in as: ${cred.email}`)
      break
    } else {
      console.log(`   ❌ Failed: ${cred.email} — ${result.data.message || result.status}`)
    }
  }

  if (!token) {
    console.log('\n⚠️  Could not auto-login. Please check admin credentials.')
    console.log('   You can add a service manually from the admin panel.')
    return
  }

  // ── Step 2: Get categories ────────────────────────────────────────────────
  console.log('\n📂 Step 2: Fetching categories...')
  const catRes = await get(`${BASE}/services/categories/all`, token)
  const categories = catRes.data || []
  console.log(`   Found ${categories.length} categories`)
  
  if (categories.length === 0) {
    console.log('   Creating a category first...')
    const newCat = await post(`${BASE}/services/categories/create`, 
      { name: 'Hair Care', description: 'Hair services', status: 'active' }, token)
    if (newCat.status === 201) {
      categories.push(newCat.data)
      console.log(`   ✅ Category created: ${newCat.data.name}`)
    }
  }

  const catId = categories[0]._id
  console.log(`   Using category: ${categories[0].name} (${catId})`)

  // ── Step 3: Add a test service ────────────────────────────────────────────
  console.log('\n💅 Step 3: Adding test service...')
  const svcRes = await post(`${BASE}/services`, {
    name: 'Hair Cut & Style',
    category: catId,
    description: 'Premium hair cut and styling service',
    duration: 45,
    price: 1500,
    discount: 10,
    status: 'active',
    imageUrl: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400'
  }, token)

  if (svcRes.status === 201) {
    console.log(`   ✅ Service added! ID: ${svcRes.data.data._id}`)
    const svcId = svcRes.data.data._id

    // ── Step 4: Add a test deal ──────────────────────────────────────────────
    console.log('\n🏷️  Step 4: Adding test deal...')
    const today = new Date()
    const nextMonth = new Date(today)
    nextMonth.setMonth(nextMonth.getMonth() + 1)

    const dealRes = await post(`${BASE}/deals`, {
      title: 'Welcome Deal - 20% OFF',
      description: 'Special introductory offer for new customers',
      services: [svcId],
      discountType: 'percentage',
      discountValue: 20,
      originalPrice: 1500,
      dealPrice: 1200,
      startDate: today.toISOString().split('T')[0],
      endDate: nextMonth.toISOString().split('T')[0],
      status: 'active',
      imageUrl: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400'
    }, token)

    if (dealRes.status === 201) {
      console.log(`   ✅ Deal added! ID: ${dealRes.data.data._id}`)
    } else {
      console.log(`   ❌ Deal failed: ${JSON.stringify(dealRes.data)}`)
    }
  } else {
    console.log(`   ❌ Service failed: ${JSON.stringify(svcRes.data)}`)
  }

  // ── Step 5: Verify ────────────────────────────────────────────────────────
  console.log('\n🔍 Step 5: Verifying data in DB...')
  const services = await get(`${BASE}/services`)
  const deals = await get(`${BASE}/deals`)
  console.log(`   💅 Services in DB: ${(services.data || []).length}`)
  console.log(`   🏷️  Deals in DB: ${(deals.data || []).length}`)
  
  console.log('\n✅ All done! Check your admin panel now.')
}

main().catch(err => { console.error('Fatal:', err.message); process.exit(1) })
