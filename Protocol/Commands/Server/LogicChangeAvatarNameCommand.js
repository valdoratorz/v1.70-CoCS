//CoC1.70 ARMv7 decode VM0x769e4 and server-command base VM0x771d0
//The confirmation carries only the name. Native execute sets nameSetByUser to true.
class LogicChangeAvatarNameCommand {
  static type = 3

  static decode(stream) {
    const name = stream.readString() //name
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //commandSubTick
    return { type: 3, name, commandId, subTick }
  }

  static encode(stream, command) {
    stream.writeString(command.name) //name
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicChangeAvatarNameCommand
