'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class PlanParticipant extends Model {
    static associate(models) {
      PlanParticipant.belongsTo(models.HangoutPlan, {
        foreignKey: 'planId',
        as: 'plan',
        onDelete: 'CASCADE',
      });
      PlanParticipant.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
        onDelete: 'CASCADE',
      });
    }
  }

  PlanParticipant.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      planId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: 'plan_id',
      },
      userId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: 'user_id',
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'PENDING',
        validate: {
          isIn: {
            args: [['PENDING', 'APPROVED', 'REJECTED', 'LEFT']],
            msg: 'Status peserta tidak dikenal',
          },
        },
      },
      note: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      joinedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'joined_at',
      },
    },
    {
      sequelize,
      tableName: 'plan_participants',
      underscored: true,
      timestamps: false,
      indexes: [
        { name: 'idx_participants_plan', fields: ['plan_id'] },
        { name: 'idx_participants_user', fields: ['user_id'] },
        {
          name: 'plan_participants_plan_id_user_id_key',
          unique: true,
          fields: ['plan_id', 'user_id'],
        },
      ],
    },
  );

  return PlanParticipant;
};
