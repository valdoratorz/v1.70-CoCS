const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9bb68
class AppleBillingProcessedByServerMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 20151
    this.client = client
    this.nativeString = fields.nativeString ?? null
    this.nativeField0 = fields.nativeField0 ?? 0
  }

  decode() {
    this.nativeString = this.readString() //nativeString
    this.nativeField0 = this.readInt() //nativeField0
  }

  encode() {
    this.writeString(this.nativeString) //nativeString
    this.writeInt(this.nativeField0) //nativeField0
  }
}

module.exports = AppleBillingProcessedByServerMessage
