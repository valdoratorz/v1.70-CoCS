const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa7080
class AttackHomeFailedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24103
    this.client = client
    this.nativeField0 = fields.nativeField0 ?? 0
    this.nativeField1 = fields.nativeField1 ?? 0
  }

  decode() {
    this.nativeField0 = this.readInt() //nativeField0
    this.nativeField1 = this.readInt() //nativeField1
  }

  encode() {
    this.writeInt(this.nativeField0) //nativeField0
    this.writeInt(this.nativeField1) //nativeField1
  }
}

module.exports = AttackHomeFailedMessage
