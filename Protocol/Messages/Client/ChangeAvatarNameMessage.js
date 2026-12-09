const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa04b8
class ChangeAvatarNameMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10212
  }

  decode() {
    this.name = this.readString() //name
    this.nameSetByUser = this.readByte() //nameSetByUser
  }

  encode() {
    this.writeString(this.name) //name
    this.writeByte(this.nameSetByUser) //nameSetByUser
  }
}

module.exports = ChangeAvatarNameMessage
