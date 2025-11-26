import dotenv from 'dotenv';
import twilio from 'twilio';

dotenv.config();

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;

console.log('\n🧪 Testing Twilio SMS Notification System...\n');
console.log('📱 Professional SMS with delivery tracking and webhooks!\n');

// Check if credentials are configured
if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
  console.error('❌ Twilio credentials not configured!');
  console.error('   Missing environment variables:');
  if (!TWILIO_ACCOUNT_SID) console.error('   - TWILIO_ACCOUNT_SID');
  if (!TWILIO_AUTH_TOKEN) console.error('   - TWILIO_AUTH_TOKEN');
  if (!TWILIO_PHONE_NUMBER) console.error('   - TWILIO_PHONE_NUMBER');
  console.error('\n💡 Please configure these in your .env file');
  console.error('   See ENV_SETUP.md for instructions\n');
  process.exit(1);
}

// Initialize Twilio client
const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

async function testTwilioSMS() {
  try {
    console.log('📱 Test 1: Sending Custom Notification via Twilio');
    
    // For testing, we'll use the Twilio phone number itself as recipient
    // In production, use verified phone numbers
    const testPhoneNumber = TWILIO_PHONE_NUMBER;
    
    const message = await client.messages.create({
      body: '🏥 MediSync Pharmacy - Test SMS\n\nThis is a test notification from your pharmacy management system.\n\n✅ SMS delivery tracking is working!\n\nThank you for using MediSync! 💊',
      from: TWILIO_PHONE_NUMBER,
      to: testPhoneNumber
    });
    
    console.log('✅ Custom notification sent successfully via Twilio!');
    console.log(`   Message ID: ${message.sid}`);
    console.log(`   Status: ${message.status}`);
    console.log(`   From: ${message.from}`);
    console.log(`   To: ${message.to}`);
    console.log(`   Service: Twilio (Professional SMS with delivery tracking)\n`);
    
    // Get message details for tracking
    const messageDetails = await client.messages(message.sid).fetch();
    console.log('📊 Message Details:');
    console.log(`   Price: ${messageDetails.price || 'Trial credits used'}`);
    console.log(`   Price Unit: ${messageDetails.priceUnit || 'N/A'}`);
    console.log(`   Error Code: ${messageDetails.errorCode || 'None'}`);
    console.log(`   Error Message: ${messageDetails.errorMessage || 'None'}\n`);
    
    console.log('🎉 Twilio SMS Test Successful!');
    console.log('   Your SMS notification system is ready to use.\n');
    
    return true;
    
  } catch (error) {
    console.error('❌ Error sending SMS via Twilio:');
    console.error(`   Error: ${error.message}`);
    
    if (error.code === 21211) {
      console.error('   💡 Invalid phone number format. Use E.164 format: +1234567890');
    } else if (error.code === 20003) {
      console.error('   💡 Invalid credentials. Check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN');
    } else if (error.code === 21608) {
      console.error('   💡 Phone number not verified. Add to Verified Caller IDs in Twilio Console');
    }
    
    console.error('\n📖 For help, see ENV_SETUP.md or visit: https://www.twilio.com/docs\n');
    return false;
  }
}

async function checkAccountBalance() {
  try {
    console.log('💰 Checking Account Balance...\n');
    
    const account = await client.api.accounts(TWILIO_ACCOUNT_SID).fetch();
    
    console.log('📊 Account Information:');
    console.log(`   Account SID: ${account.sid}`);
    console.log(`   Account Status: ${account.status}`);
    console.log(`   Account Type: ${account.type}`);
    console.log(`   Date Created: ${account.dateCreated}`);
    console.log(`   Friendly Name: ${account.friendlyName}\n`);
    
    return true;
    
  } catch (error) {
    console.error('⚠️  Could not fetch account details:');
    console.error(`   Error: ${error.message}\n`);
    return false;
  }
}

async function runTests() {
  console.log('═'.repeat(60));
  console.log('🚀 TWILIO SMS NOTIFICATION SYSTEM TEST');
  console.log('═'.repeat(60) + '\n');
  
  // Check account
  await checkAccountBalance();
  
  // Test SMS
  const smsSuccess = await testTwilioSMS();
  
  console.log('═'.repeat(60));
  if (smsSuccess) {
    console.log('✅ ALL TESTS PASSED - System is ready!');
  } else {
    console.log('❌ TESTS FAILED - Please check configuration');
  }
  console.log('═'.repeat(60) + '\n');
  
  process.exit(smsSuccess ? 0 : 1);
}

// Run tests
runTests();
