SUI object id : 0x2d10d4225f2ecf65fe894c0c45a0aa8790ab954f95c4d779ee7226b61dbbf90b
Pakage ID (Publish Object) : 0x90f059bc9877cc335fa05134d77aa1dba5fd4cf97fe82dcdda9d45fbeb666cb1   

sui client call \
  --package 0xabc... \
  --module counter \
  --function create \
  --args<ObjectID><arg
  --gas-budget 10000000

sui client upgrade --package-path <PATH_TO_YOUR_PACKAGE> --upgrade-capability <UPGRADE_CAP_OBJECT_ID> --gas-budget <GAS_AMOUNT>

//init_user
sui client call \
  --package 0x90f059bc9877cc335fa05134d77aa1dba5fd4cf97fe82dcdda9d45fbeb666cb1 \
  --module convertfile\
  --function init_user \
  --gas-budget 10000000


  File Object ID :0x2d10d4225f2ecf65fe894c0c45a0aa8790ab954f95c4d779ee7226b61dbbf90b

//  buy_usage
sui client call `
  --package 0x90f059bc9877cc335fa05134d77aa1dba5fd4cf97fe82dcdda9d45fbeb666cb1 `
  --module convertfile `
  --function buy_usage `
  --args 0x2d10d4225f2ecf65fe894c0c45a0aa8790ab954f95c4d779ee7226b61dbbf90b
  --gas-budget 10000000

