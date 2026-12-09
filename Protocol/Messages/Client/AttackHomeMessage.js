const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0xa7130
class AttackHomeMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14106
  }

  decode() {
    this.homeHighId = this.readInt() //homeHighId
    this.homeLowId = this.readInt() //homeLowId
    this.nativeField0 = this.readInt() //nativeField0
    this.nativeField1 = this.readInt() //nativeField1
  }

  encode() {
    this.writeInt(this.homeHighId) //homeHighId
    this.writeInt(this.homeLowId) //homeLowId
    this.writeInt(this.nativeField0) //nativeField0
    this.writeInt(this.nativeField1) //nativeField1
  }
}

module.exports = AttackHomeMessage
