const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9c2a8
class BillingRequestFailedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 20121
    this.client = client
    this.reason = fields.reason ?? 0
    this.message = fields.message ?? null
  }

  encode() {
    this.writeInt(this.reason) //reason
    this.writeString(this.message) //message
  }

  decode() {
    this.reason = this.readInt() //reason
    this.message = this.readString() //message
  }
}

module.exports = BillingRequestFailedMessage
