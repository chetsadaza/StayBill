const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
  dormitoryName: {
    type: String,
    default: 'หอพัก StayBill'
  },
  dormitoryLogo: {
    type: String,
    default: ''
  },
  address: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    default: ''
  },
  defaultWaterRate: {
    type: Number,
    default: 18
  },
  defaultElectricityRate: {
    type: Number,
    default: 8
  },
  paymentQrImage: {
    type: String,
    default: ''
  },
  bankName: {
    type: String,
    default: ''
  },
  bankAccountName: {
    type: String,
    default: ''
  },
  bankAccountNumber: {
    type: String,
    default: ''
  },
  invoiceNotes: {
    type: [String],
    default: [
      'กรุณาชำระเงินภายในวันที่ 5 ของเดือน เพื่อหลีกเลี่ยงค่าปรับล่าช้า',
      'สามารถชำระผ่านการโอนบัญชีธนาคารแล้วส่งหลักฐานให้กับผู้ดูแลระบบ'
    ]
  },
  // LINE OA Integration (secrets stored encrypted & hidden by default)
  lineChannelSecret: {
    type: String,
    default: '',
    select: false
  },
  lineChannelAccessToken: {
    type: String,
    default: '',
    select: false
  },
  // SlipOK Integration
  slipokBranchId: {
    type: String,
    default: ''
  },
  slipokApiKey: {
    type: String,
    default: '',
    select: false
  },
  slipokReceiverName: {
    type: String,
    default: ''
  },
  slipokReceiverAccount: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Setting', settingSchema);
