//CoC1.70 ARMv7 native decode at VM0x73714
//The native encoder writes a resource data reference, amount, optional nested command, then subTick.
class LogicBuyResourcesCommand {
  static type = 518

  static decode(stream, factory, depth) {
    const resourceDataId = stream.readInt() //resourceDataId
    const amount = stream.readInt() //amount
    const hasCommand = stream.readByte() //hasCommand
    if (hasCommand !== 0 && hasCommand !== 1) throw new Error('Invalid nested command flag')
    const command = hasCommand ? factory.decode(stream, depth + 1) : null
    const subTick = stream.readInt() //commandSubTick
    return { type: 518, resourceDataId, amount, command, subTick }
  }

  static encode(stream, command, factory, depth) {
    stream.writeInt(command.resourceDataId) //resourceDataId
    stream.writeInt(command.amount) //amount
    stream.writeByte(command.command ? 1 : 0) //hasCommand
    if (command.command) factory.encode(stream, command.command, depth + 1)
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicBuyResourcesCommand
