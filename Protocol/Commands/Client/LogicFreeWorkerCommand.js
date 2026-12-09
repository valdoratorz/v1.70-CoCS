//CoC1.70 ARMv7 native decode at VM0x75124
class LogicFreeWorkerCommand {
  static type = 521

  static decode(stream, factory, depth) {
    const subTick = stream.readInt() //commandSubTick
    const hasCommand = stream.readByte() //hasCommand
    if (hasCommand !== 0 && hasCommand !== 1) throw new Error('Invalid nested command flag')
    const command = hasCommand ? factory.decode(stream, depth + 1) : null
    return { type: 521, subTick, command }
  }

  static encode(stream, command, factory, depth) {
    stream.writeInt(command.subTick) //commandSubTick
    stream.writeByte(command.command ? 1 : 0) //hasCommand
    if (command.command) factory.encode(stream, command.command, depth + 1)
  }
}

module.exports = LogicFreeWorkerCommand
