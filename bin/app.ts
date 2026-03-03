#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { CrashAlertStack } from '../lib/crash-alert-stack';

const app = new cdk.App();
new CrashAlertStack(app, 'CrashAlertStack');
