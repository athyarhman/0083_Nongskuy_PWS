'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class HangoutPlan extends Model {
    static associate(models) {
      HangoutPlan.belongsTo(models.User, {
        foreignKey: 'hostId',
        as: 'host',
        onDelete: 'CASCADE',
      });
      HangoutPlan.belongsTo(models.Cafe, {
        foreignKey: 'cafeId',
        as: 'cafe',
        onDelete: 'CASCADE',
      });
      HangoutPlan.hasMany(models.PlanParticipant, {
        foreignKey: 'planId',
        as: 'participants',
        onDelete: 'CASCADE',
      });
      HangoutPlan.hasMany(models.Review, {
        foreignKey: 'planId',
        as: 'reviews',
        onDelete: 'SET NULL',
      });
    }
  }

  HangoutPlan.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      title: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { len: { args: [5, 150], msg: 'Judul rencana harus 5 sampai 150 karakter' } },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      hostId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: 'host_id',
      },
      cafeId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: 'cafe_id',
      },
      scheduledAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'scheduled_at',
      },
      maxParticipants: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 4,
        field: 'max_participants',
        validate: { min: 2, max: 20 },
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'OPEN',
        validate: {
          isIn: {
            args: [['OPEN', 'FULL', 'CANCELLED', 'COMPLETED']],
            msg: 'Status rencana tidak dikenal',
          },
        },
      },
      genderPreference: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'ANY',
        field: 'gender_preference',
        validate: {
          isIn: {
            args: [['ANY', 'PRIA', 'WANITA']],
            msg: 'Preferensi peserta tidak dikenal',
          },
        },
      },
    },
    {
      sequelize,
      tableName: 'hangout_plans',
      underscored: true,
      timestamps: true,
      indexes: [
        { name: 'idx_plans_host', fields: ['host_id'] },
        { name: 'idx_plans_cafe', fields: ['cafe_id'] },
        { name: 'idx_plans_status', fields: ['status'] },
        { name: 'idx_plans_scheduled', fields: ['scheduled_at'] },
      ],
    },
  );

  return HangoutPlan;
};
