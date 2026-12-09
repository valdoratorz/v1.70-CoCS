const PiranhaMessage = require('../../PiranhaMessage')

class LoginMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10101
  }

  encode() {
    this.writeInt(this.accountHighId) //accountHighId
    this.writeInt(this.accountLowId) //accountLowId
    this.writeString(this.passToken) //passToken
    if (this.clientMajorVersion !== undefined) {
      this.writeInt(this.clientMajorVersion) //clientMajorVersion
      this.writeInt(0) //reservedVersionInt
      this.writeInt(this.clientBuild) //clientBuild
      this.writeString(this.resourceSha) //resourceSha
      this.writeString(this.udid ?? null) //udid
      this.writeString(this.openUdid ?? null) //openUdid
      this.writeString(this.macAddress ?? null) //macAddress
      this.writeString(this.device ?? null) //device
    }
  }

  decode() {
    this.accountHighId = this.readInt() //accountHighId
    this.accountLowId = this.readInt() //accountLowId
    this.passToken = this.readString() //passToken
    if (this.offset < this.buffer.length) {
      this.clientMajorVersion = this.readInt() //clientMajorVersion
      this.reservedVersionInt = this.readInt() //reservedVersionInt
      this.clientBuild = this.readInt() //clientBuild
      this.resourceSha = this.readString() //resourceSha
      if (this.offset < this.buffer.length) {
        this.udid = this.readString() //udid
        this.openUdid = this.readString() //openUdid
        this.macAddress = this.readString() //macAddress
        this.device = this.readString() //device
      }
    }
  }
}

module.exports = LoginMessage
