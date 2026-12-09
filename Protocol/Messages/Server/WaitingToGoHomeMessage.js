const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa8f2c
class WaitingToGoHomeMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24112
    this.client = client
    this.remainingSeconds = fields.remainingSeconds ?? 0
  }

  encode() {
    this.writeInt(this.remainingSeconds) //remainingSeconds
  }

  decode() {
    this.remainingSeconds = this.readInt() //remainingSeconds
  }
}

module.exports = WaitingToGoHomeMessage
