const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa6ba0
class GamecenterAccountBoundMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24211
    this.client = client
    this.nativeField0 = fields.nativeField0 ?? 0
  }

  decode() {
    this.nativeField0 = this.readInt() //nativeField0
  }

  encode() {
    this.writeInt(this.nativeField0) //nativeField0
  }
}

module.exports = GamecenterAccountBoundMessage
