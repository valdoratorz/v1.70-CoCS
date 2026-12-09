const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa8450
class OutOfSyncMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24104
    this.client = client
    this.nativeField0 = fields.nativeField0 ?? 0
    this.nativeField1 = fields.nativeField1 ?? 0
    this.nativeField2 = fields.nativeField2 ?? 0
  }

  encode() {
    this.writeInt(this.nativeField0) //nativeField0
    this.writeInt(this.nativeField1) //nativeField1
    this.writeInt(this.nativeField2) //nativeField2
  }

  decode() {
    this.nativeField0 = this.readInt() //nativeField0
    this.nativeField1 = this.readInt() //nativeField1
    this.nativeField2 = this.readInt() //nativeField2
  }
}

module.exports = OutOfSyncMessage
