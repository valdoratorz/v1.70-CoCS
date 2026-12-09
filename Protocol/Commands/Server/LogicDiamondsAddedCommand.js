//CoC1.70 ARMv7 decode VM0x76b70 and server-command base VM0x771d0
class LogicDiamondsAddedCommand {
  static type = 7

  static decode(stream) {
    const nativeFlag = stream.readByte() //nativeFlag
    const diamonds = stream.readInt() //diamonds
    const nativeString = stream.readString() //nativeString
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //commandSubTick
    return { type: 7, nativeFlag, diamonds, nativeString, commandId, subTick }
  }

  static encode(stream, command) {
    stream.writeByte(command.nativeFlag) //nativeFlag
    stream.writeInt(command.diamonds) //diamonds
    stream.writeString(command.nativeString) //nativeString
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicDiamondsAddedCommand
