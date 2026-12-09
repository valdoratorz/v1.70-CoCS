const PiranhaMessage = require('../../PiranhaMessage')
const config = require('../../../config.json')

//CoC1.70 ARMv7 decode VM0x9cab8; session and play-time getters at 0x9cb98 and 0x9cb94.
class LoginOkMessage extends PiranhaMessage {
  constructor(client, account) {
    super()
    this.client = client
    this.account = account
    this.id = 20104
    this.version = config.clientVariant === 'original-armv7' ? 0 : 1
  }

  encode() {
    const account = this.account
    this.writeInt(0) //accountHighId
    this.writeInt(account.id) //accountLowId
    this.writeInt(0) //homeHighId
    this.writeInt(account.id) //homeLowId
    this.writeString(account.token) //passToken
    this.writeString(null) //facebookId
    this.writeString(null) //gameCenterId
    this.writeInt(1) //serverMajorVersion
    this.writeInt(70) //serverBuild
    this.writeInt(0) //contentVersion
    this.writeString('dev') //serverEnvironment
    this.writeInt(1) //sessionCount
    this.writeInt(0) //playTimeSeconds
    this.writeInt(0) //daysSinceStartedPlaying
    if (this.version >= 1) this.writeString(null) //facebookAppId
  }

  decode() {
    this.accountHighId = this.readInt() //accountHighId
    this.accountLowId = this.readInt() //accountLowId
    this.homeHighId = this.readInt() //homeHighId
    this.homeLowId = this.readInt() //homeLowId
    this.passToken = this.readString() //passToken
    this.facebookId = this.readString() //facebookId
    this.gameCenterId = this.readString() //gameCenterId
    this.serverMajorVersion = this.readInt() //serverMajorVersion
    this.serverBuild = this.readInt() //serverBuild
    this.contentVersion = this.readInt() //contentVersion
    this.serverEnvironment = this.readString() //serverEnvironment
    this.sessionCount = this.readInt() //sessionCount
    this.playTimeSeconds = this.readInt() //playTimeSeconds
    this.daysSinceStartedPlaying = this.readInt() //daysSinceStartedPlaying
    if (this.version >= 1) this.facebookAppId = this.readString() //facebookAppId
  }
}

module.exports = LoginOkMessage
