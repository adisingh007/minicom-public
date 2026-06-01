import type { QueryInterface, DataTypes as SequelizeDataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface, Sequelize: typeof SequelizeDataTypes) {
  await queryInterface.addColumn('messages', 'customer_id', {
    type: Sequelize.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id',
    },
  });
  await queryInterface.addIndex('messages', ['customer_id']);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.removeIndex('messages', ['customer_id']);
  await queryInterface.removeColumn('messages', 'customer_id');
}
